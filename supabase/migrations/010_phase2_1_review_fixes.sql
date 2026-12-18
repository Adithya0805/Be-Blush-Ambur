-- ============================================================================
-- BE BLUSH AMBUR — MIGRATION 010: PHASE 2.1 REVIEW CORRECTIONS
-- 1. Opportunistic expired rate-limit cleanup in check_rate_limit
-- 2. Explicit chair/resource eligibility in create_booking_request (salon vs bridal)
-- 3. Fresh live booking status on idempotency recovery (never stale cached status)
-- 4. Strict expired-hold rejection in reschedule_booking_pass, cancel_booking_pass, admin_confirm_booking
-- 5. Multi-service waitlist support (waitlist.service_ids + create_waitlist_request)
-- ============================================================================

-- 1. Opportunistic cleanup in check_rate_limit
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket TEXT,
  p_key TEXT,
  p_max_hits INTEGER DEFAULT 10,
  p_window_seconds INTEGER DEFAULT 900
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bucket TEXT := left(btrim(coalesce(p_bucket, 'default')), 64);
  v_key TEXT := left(btrim(coalesce(p_key, 'unknown')), 160);
  v_max INTEGER := GREATEST(1, coalesce(p_max_hits, 10));
  v_win INTEGER := GREATEST(1, coalesce(p_window_seconds, 900));
  v_row public.api_rate_limits%ROWTYPE;
BEGIN
  IF v_bucket = '' OR v_key = '' THEN
    RETURN jsonb_build_object('allowed', true, 'remaining', v_max, 'retry_after_seconds', 0);
  END IF;

  -- Clean up expired rate-limit rows older than 1 hour to prevent unbounded growth
  DELETE FROM public.api_rate_limits
  WHERE expires_at <= now() - interval '1 hour';

  INSERT INTO public.api_rate_limits (bucket, rate_key, hit_count, window_started_at, expires_at)
  VALUES (v_bucket, v_key, 1, now(), now() + make_interval(secs => v_win))
  ON CONFLICT (bucket, rate_key) DO UPDATE
  SET
    hit_count = CASE
      WHEN public.api_rate_limits.expires_at <= now() THEN 1
      ELSE public.api_rate_limits.hit_count + 1
    END,
    window_started_at = CASE
      WHEN public.api_rate_limits.expires_at <= now() THEN now()
      ELSE public.api_rate_limits.window_started_at
    END,
    expires_at = CASE
      WHEN public.api_rate_limits.expires_at <= now() THEN now() + make_interval(secs => v_win)
      ELSE public.api_rate_limits.expires_at
    END
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'allowed', v_row.hit_count <= v_max,
    'hit_count', v_row.hit_count,
    'remaining', GREATEST(0, v_max - v_row.hit_count),
    'retry_after_seconds', GREATEST(1, ceil(extract(epoch FROM (v_row.expires_at - now())))::INTEGER)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, TEXT, INTEGER, INTEGER) TO service_role;

-- 2 & 3. Hardened create_booking_request (chair eligibility + fresh idempotency recovery)
CREATE OR REPLACE FUNCTION public.create_booking_request(
  p_date DATE,
  p_time SMALLINT,
  p_chair TEXT,
  p_slot_count SMALLINT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_service_ids TEXT[] DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_request_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_idem_key TEXT := nullif(left(btrim(coalesce(p_idempotency_key, '')), 128), '');
  v_req_hash TEXT := nullif(left(btrim(coalesce(p_request_hash, '')), 128), '');
  v_idem public.booking_idempotency%ROWTYPE;
  v_existing public.bookings%ROWTYPE;
  v_phone TEXT;
  v_name TEXT;
  v_svc public.services%ROWTYPE;
  v_unique_ids TEXT[];
  v_total_price INTEGER := 0;
  v_total_minutes INTEGER := 0;
  v_svc_count INTEGER := 0;
  v_has_bridal BOOLEAN := FALSE;
  v_svc_label TEXT;
  v_svc_name TEXT;
  v_settings public.site_settings%ROWTYPE;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_db_slot_count SMALLINT;
  v_slot_count SMALLINT;
  v_active_holds INTEGER := 0;
  v_hr INTEGER;
  v_booking_id TEXT;
  v_ref_code TEXT;
  v_pass_key TEXT;
  v_slot_key TEXT;
  v_slot_keys TEXT[] := '{}';
  v_start_epoch_ms BIGINT;
  v_expires_at TIMESTAMPTZ := now() + interval '3 hours';
  v_expired_booking_ids TEXT[];
  v_result JSONB;
BEGIN
  -- 0. Durable idempotency check with FRESH live booking status
  IF v_idem_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('idem:' || v_idem_key));
    DELETE FROM public.booking_idempotency WHERE expires_at <= now();

    SELECT * INTO v_idem
    FROM public.booking_idempotency
    WHERE idempotency_key = v_idem_key;

    IF FOUND THEN
      IF coalesce(v_idem.request_hash, '') <> coalesce(v_req_hash, '') THEN
        RAISE EXCEPTION 'Idempotency key conflict: request parameters do not match the original booking attempt.';
      END IF;

      SELECT * INTO v_existing
      FROM public.bookings
      WHERE id = v_idem.booking_id;

      IF FOUND THEN
        -- If held booking has expired since creation, reflect expired/cancelled state
        IF v_existing.status = 'held' AND v_existing.expires_at IS NOT NULL AND v_existing.expires_at <= now() THEN
          DELETE FROM public.booking_slots WHERE booking_id = v_existing.id;
          UPDATE public.bookings SET status = 'cancelled', expires_at = NULL WHERE id = v_existing.id;
          v_existing.status := 'cancelled';
          v_existing.expires_at := NULL;
        END IF;

        RETURN jsonb_build_object(
          'id', v_existing.id,
          'reference_code', v_existing.reference_code,
          'pass_key', v_existing.pass_key,
          'chair', v_existing.chair,
          'date', to_char(v_existing.date, 'YYYY-MM-DD'),
          'time', v_existing.time,
          'slot_count', v_existing.slot_count,
          'slot_key', v_existing.slot_key,
          'slot_keys', v_existing.slot_keys,
          'estimated_minutes', v_existing.estimated_minutes,
          'start_epoch_ms', v_existing.start_epoch_ms,
          'service_id', v_existing.service_id,
          'service_name', v_existing.service_name,
          'price_label', v_existing.price_label,
          'customer_name', v_existing.customer_name,
          'customer_phone', v_existing.customer_phone,
          'notes', v_existing.notes,
          'status', v_existing.status,
          'source', v_existing.source,
          'payment_terms', v_existing.payment_terms,
          'expires_at', v_existing.expires_at
        );
      END IF;

      RETURN v_idem.response_json;
    END IF;
  END IF;

  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF length(v_name) < 2 OR length(v_name) > 80 THEN
    RAISE EXCEPTION 'Please enter your full name (2 to 80 characters).';
  END IF;

  v_phone := public.normalize_indian_phone(p_customer_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.';
  END IF;

  -- 1. Release expired holds (> 3 hours) inline without cron
  SELECT array_agg(DISTINCT booking_id) INTO v_expired_booking_ids
  FROM public.booking_slots
  WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

  IF v_expired_booking_ids IS NOT NULL AND array_length(v_expired_booking_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots
    WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

    UPDATE public.bookings
    SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_booking_ids) AND status = 'held';
  END IF;

  -- 2. Enforce max 2 active holds per phone number
  SELECT count(*)::INTEGER INTO v_active_holds
  FROM public.bookings
  WHERE customer_phone = v_phone
    AND status = 'held'
    AND (expires_at IS NULL OR expires_at > now());

  IF v_active_holds >= 2 THEN
    RAISE EXCEPTION 'Maximum 2 active holds allowed per phone number.';
  END IF;

  -- 3. Strict service validation (reject unknown or unpublished service IDs)
  IF p_service_ids IS NOT NULL AND array_length(p_service_ids, 1) > 0 THEN
    SELECT array_agg(DISTINCT sid) INTO v_unique_ids
    FROM unnest(p_service_ids) AS sid
    WHERE btrim(coalesce(sid, '')) <> '';

    IF v_unique_ids IS NULL OR array_length(v_unique_ids, 1) IS NULL THEN
      RAISE EXCEPTION 'Selected service is unknown or unpublished.';
    END IF;

    SELECT
      count(*)::INTEGER,
      coalesce(sum(price), 0)::INTEGER,
      coalesce(sum(estimated_minutes), 0)::INTEGER,
      bool_or(
        id LIKE 'mk-%'
        OR id IN ('hd-bridal', 'muhurtham-bridal', 'reception-glam', 'party-event-look')
        OR (lower(name) ~ '(bridal|muhurtham|reception|engagement|airbrush|party makeover)' AND lower(name) NOT LIKE '%pre-bridal%' AND lower(name) NOT LIKE '%pre bridal%')
      )
    INTO v_svc_count, v_total_price, v_total_minutes, v_has_bridal
    FROM public.services
    WHERE id = ANY(v_unique_ids) AND published = TRUE;

    IF v_svc_count <> array_length(v_unique_ids, 1) THEN
      RAISE EXCEPTION 'Selected service is unknown or unpublished.';
    END IF;

    SELECT * INTO v_svc
    FROM public.services
    WHERE id = ANY(v_unique_ids) AND published = TRUE
    ORDER BY sort_order ASC
    LIMIT 1;
  ELSE
    SELECT * INTO v_svc
    FROM public.services
    WHERE id = p_service_id AND published = TRUE
    LIMIT 1;

    IF v_svc.id IS NULL THEN
      RAISE EXCEPTION 'Selected service is unknown or unpublished.';
    END IF;

    v_svc_count := 1;
    v_total_price := v_svc.price;
    v_total_minutes := v_svc.estimated_minutes;
    v_has_bridal := (
      v_svc.id LIKE 'mk-%'
      OR v_svc.id IN ('hd-bridal', 'muhurtham-bridal', 'reception-glam', 'party-event-look')
      OR (lower(v_svc.name) ~ '(bridal|muhurtham|reception|engagement|airbrush|party makeover)' AND lower(v_svc.name) NOT LIKE '%pre-bridal%' AND lower(v_svc.name) NOT LIKE '%pre bridal%')
    );
  END IF;

  -- 3b. Explicit chair/resource eligibility enforcement
  IF v_has_bridal AND p_chair <> 'bridal' THEN
    RAISE EXCEPTION 'Bridal and special-event services require the Bridal Suite.';
  END IF;
  IF NOT v_has_bridal AND p_chair <> 'salon' THEN
    RAISE EXCEPTION 'Regular salon services must be booked on the Salon Chair.';
  END IF;

  -- 4. Strict duration & max 360-minute cap (no silent truncation)
  IF v_total_minutes IS NULL OR v_total_minutes <= 0 THEN
    RAISE EXCEPTION 'Selected service duration is invalid.';
  END IF;

  IF v_total_minutes > 360 THEN
    RAISE EXCEPTION 'Online bookings are limited to 360 minutes (6 hours) per appointment.';
  END IF;

  v_db_slot_count := GREATEST(1, ceil(v_total_minutes / 60.0)::SMALLINT);
  IF p_slot_count IS NOT NULL AND p_slot_count < v_db_slot_count THEN
    RAISE EXCEPTION 'Slot count cannot be smaller than required service duration (% slots).', v_db_slot_count;
  END IF;
  v_slot_count := v_db_slot_count;

  v_svc_name := CASE
    WHEN v_svc_count > 1 THEN v_svc.name || ' + ' || (v_svc_count - 1) || ' more'
    ELSE v_svc.name
  END;
  v_svc_label := '₹' || trim(to_char(v_total_price, 'FM999,999,990'));

  -- 5. Validate studio hours & holidays
  SELECT * INTO v_settings FROM public.site_settings WHERE id = 'site';
  IF p_chair = 'bridal' THEN
    v_open_hour := coalesce(v_settings.bridal_open_hour, 4);
    v_close_hour := coalesce(v_settings.bridal_close_hour, 21);
  ELSE
    v_open_hour := coalesce(v_settings.salon_open_hour, 9);
    v_close_hour := coalesce(v_settings.salon_close_hour, 21);
  END IF;

  IF p_time < v_open_hour OR (p_time + v_slot_count) > v_close_hour THEN
    RAISE EXCEPTION 'Selected time is outside studio operating hours.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.holidays
    WHERE date = p_date AND published = TRUE AND chair_scope IN ('all', p_chair)
  ) THEN
    RAISE EXCEPTION 'Studio is closed on this date for a holiday.';
  END IF;

  v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_start_epoch_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past.';
  END IF;

  -- 6. Validate blocked_slots for each consecutive hour
  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    IF EXISTS (
      SELECT 1 FROM public.blocked_slots
      WHERE date = p_date AND time = v_hr AND chair = p_chair
    ) THEN
      RAISE EXCEPTION 'One of the selected hours is blocked by the studio.';
    END IF;
    v_slot_keys := array_append(v_slot_keys, to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00');
  END LOOP;

  v_slot_key := v_slot_keys[1];
  v_booking_id := 'bk_' || to_char(p_date, 'YYYYMMDD') || '_' || lpad(p_time::TEXT, 2, '0') || '_' || substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 8);
  v_ref_code := 'BB-' || to_char(p_date, 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 4));
  v_pass_key := v_ref_code || '_' || v_phone;

  -- 7. Insert booking + booking_slots atomically
  INSERT INTO public.bookings (
    id, reference_code, pass_key, chair, date, time, slot_count,
    slot_key, slot_keys, estimated_minutes, start_epoch_ms,
    service_id, service_name, price_inr, price_label,
    customer_name, customer_phone, notes, status, source, payment_terms, expires_at
  ) VALUES (
    v_booking_id, v_ref_code, v_pass_key, p_chair, p_date, p_time, v_slot_count,
    v_slot_key, v_slot_keys, v_total_minutes, v_start_epoch_ms,
    v_svc.id, v_svc_name, v_total_price, v_svc_label,
    v_name, v_phone, left(btrim(coalesce(p_notes, '')), 400), 'held', 'online', 'pay_at_studio', v_expires_at
  );

  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
    VALUES (
      p_date,
      v_hr::SMALLINT,
      p_chair,
      to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      'held',
      v_booking_id,
      v_expires_at
    );
  END LOOP;

  v_result := jsonb_build_object(
    'id', v_booking_id,
    'reference_code', v_ref_code,
    'pass_key', v_pass_key,
    'chair', p_chair,
    'date', to_char(p_date, 'YYYY-MM-DD'),
    'time', p_time,
    'slot_count', v_slot_count,
    'slot_key', v_slot_key,
    'slot_keys', v_slot_keys,
    'estimated_minutes', v_total_minutes,
    'start_epoch_ms', v_start_epoch_ms,
    'service_id', v_svc.id,
    'service_name', v_svc_name,
    'price_label', v_svc_label,
    'customer_name', v_name,
    'customer_phone', v_phone,
    'notes', left(btrim(coalesce(p_notes, '')), 400),
    'status', 'held',
    'source', 'online',
    'payment_terms', 'pay_at_studio',
    'expires_at', v_expires_at
  );

  IF v_idem_key IS NOT NULL THEN
    INSERT INTO public.booking_idempotency (idempotency_key, request_hash, booking_id, response_json)
    VALUES (v_idem_key, coalesce(v_req_hash, ''), v_booking_id, v_result);
  END IF;

  RETURN v_result;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That time slot was just reserved by another guest. Please pick another hour.';
END;
$$;

DO $$
DECLARE
  fn RECORD;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'create_booking_request'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC;', fn.sig);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon;', fn.sig);
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM authenticated;', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role;', fn.sig);
  END LOOP;
END $$;

-- 4. Reject expired holds in reschedule_booking_pass, cancel_booking_pass, admin_confirm_booking
CREATE OR REPLACE FUNCTION public.reschedule_booking_pass(
  p_reference TEXT,
  p_phone TEXT,
  p_new_date DATE,
  p_new_time SMALLINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_phone TEXT := public.normalize_indian_phone(p_phone);
  v_row public.bookings%ROWTYPE;
  v_settings public.site_settings%ROWTYPE;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_slot_count SMALLINT;
  v_new_start_ms BIGINT;
  v_new_slot_keys TEXT[] := '{}';
  v_hr INTEGER;
  v_slot_status TEXT;
  v_new_expires TIMESTAMPTZ;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RAISE EXCEPTION 'Booking pass not found or verification failed.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking pass not found or verification failed.';
  END IF;

  IF v_row.status = 'held' AND v_row.expires_at IS NOT NULL AND v_row.expires_at <= now() THEN
    DELETE FROM public.booking_slots WHERE booking_id = v_row.id;
    UPDATE public.bookings SET status = 'cancelled', expires_at = NULL WHERE id = v_row.id;
    RAISE EXCEPTION 'This temporary hold has expired. Please create a new booking.';
  END IF;

  IF v_row.status NOT IN ('held', 'confirmed') THEN
    RAISE EXCEPTION 'Only active bookings can be rescheduled.';
  END IF;

  IF v_row.start_epoch_ms - (extract(epoch FROM now()) * 1000)::BIGINT < 7200000 THEN
    RAISE EXCEPTION 'Online rescheduling closes 2 hours before the appointment.';
  END IF;

  v_slot_count := GREATEST(1, LEAST(6, coalesce(v_row.slot_count, ceil(GREATEST(1, v_row.estimated_minutes) / 60.0)::SMALLINT)));

  SELECT * INTO v_settings FROM public.site_settings WHERE id = 'site';
  IF v_row.chair = 'bridal' THEN
    v_open_hour := coalesce(v_settings.bridal_open_hour, 4);
    v_close_hour := coalesce(v_settings.bridal_close_hour, 21);
  ELSE
    v_open_hour := coalesce(v_settings.salon_open_hour, 9);
    v_close_hour := coalesce(v_settings.salon_close_hour, 21);
  END IF;

  IF p_new_time < v_open_hour OR (p_new_time + v_slot_count) > v_close_hour THEN
    RAISE EXCEPTION 'Selected reschedule time is outside studio operating hours.';
  END IF;

  DELETE FROM public.booking_slots
  WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

  v_new_start_ms := (extract(epoch FROM ((p_new_date::TEXT || ' ' || lpad(p_new_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_new_start_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot reschedule to a past time slot.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.holidays
    WHERE date = p_new_date AND published = TRUE AND chair_scope IN ('all', v_row.chair)
  ) THEN
    RAISE EXCEPTION 'Studio is closed on that date.';
  END IF;

  FOR v_hr IN p_new_time .. (p_new_time + v_slot_count - 1) LOOP
    IF EXISTS (
      SELECT 1 FROM public.blocked_slots
      WHERE date = p_new_date AND time = v_hr AND chair = v_row.chair
    ) THEN
      RAISE EXCEPTION 'Selected hour is blocked by the studio.';
    END IF;
    v_new_slot_keys := array_append(v_new_slot_keys, to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_row.chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00');
  END LOOP;

  DELETE FROM public.booking_slots WHERE booking_id = v_row.id;

  v_slot_status := CASE WHEN v_row.status = 'confirmed' THEN 'confirmed' ELSE 'held' END;
  v_new_expires := CASE WHEN v_slot_status = 'held' THEN now() + interval '3 hours' ELSE NULL END;

  FOR v_hr IN p_new_time .. (p_new_time + v_slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
    VALUES (
      p_new_date,
      v_hr::SMALLINT,
      v_row.chair,
      to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_row.chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      v_slot_status,
      v_row.id,
      v_new_expires
    );
  END LOOP;

  UPDATE public.bookings
  SET date = p_new_date,
      time = p_new_time,
      slot_count = v_slot_count,
      slot_key = v_new_slot_keys[1],
      slot_keys = v_new_slot_keys,
      start_epoch_ms = v_new_start_ms,
      expires_at = v_new_expires
  WHERE id = v_row.id;

  RETURN public.lookup_booking_pass(v_ref, v_phone);
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Selected new slot is already taken.';
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_booking_pass(
  p_reference TEXT,
  p_phone TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_phone TEXT := public.normalize_indian_phone(p_phone);
  v_row public.bookings%ROWTYPE;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RAISE EXCEPTION 'Booking pass not found or verification failed.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking pass not found or verification failed.';
  END IF;

  IF v_row.status = 'held' AND v_row.expires_at IS NOT NULL AND v_row.expires_at <= now() THEN
    DELETE FROM public.booking_slots WHERE booking_id = v_row.id;
    UPDATE public.bookings SET status = 'cancelled', expires_at = NULL WHERE id = v_row.id;
    RAISE EXCEPTION 'This temporary hold has already expired.';
  END IF;

  IF v_row.status NOT IN ('held', 'confirmed') THEN
    RAISE EXCEPTION 'Only active bookings can be cancelled.';
  END IF;

  IF v_row.start_epoch_ms - (extract(epoch FROM now()) * 1000)::BIGINT < 7200000 THEN
    RAISE EXCEPTION 'Online cancellation closes 2 hours before the appointment.';
  END IF;

  DELETE FROM public.booking_slots WHERE booking_id = v_row.id;
  UPDATE public.bookings
  SET status = 'cancelled', expires_at = NULL
  WHERE id = v_row.id;

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_confirm_booking(p_booking_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.bookings%ROWTYPE;
  v_slots_updated INTEGER := 0;
BEGIN
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF v_row.status = 'held' AND v_row.expires_at IS NOT NULL AND v_row.expires_at <= now() THEN
    DELETE FROM public.booking_slots WHERE booking_id = p_booking_id;
    UPDATE public.bookings SET status = 'cancelled', expires_at = NULL WHERE id = p_booking_id;
    RAISE EXCEPTION 'Cannot confirm: hold expired.';
  END IF;

  IF v_row.status <> 'held' THEN
    RAISE EXCEPTION 'Only held bookings can be confirmed (current status: %).', v_row.status;
  END IF;

  UPDATE public.booking_slots
  SET status = 'confirmed', expires_at = NULL
  WHERE booking_id = p_booking_id;
  GET DIAGNOSTICS v_slots_updated = ROW_COUNT;

  IF v_slots_updated = 0 THEN
    RAISE EXCEPTION 'Cannot confirm: hold expired or slot lock missing.';
  END IF;

  UPDATE public.bookings
  SET status = 'confirmed', expires_at = NULL
  WHERE id = p_booking_id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_booking_pass(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_booking_pass(TEXT, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.reschedule_booking_pass(TEXT, TEXT, DATE, SMALLINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_booking_pass(TEXT, TEXT, DATE, SMALLINT) TO service_role;

REVOKE ALL ON FUNCTION public.cancel_booking_pass(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking_pass(TEXT, TEXT) TO service_role;

-- 5. Multi-service waitlist support (backward-compatible with 7-arg callers)
ALTER TABLE public.waitlist
  ADD COLUMN IF NOT EXISTS service_ids TEXT[] DEFAULT NULL;

DROP FUNCTION IF EXISTS public.create_waitlist_request(DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.create_waitlist_request(DATE, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, SMALLINT, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.create_waitlist_request(
  p_date DATE,
  p_chair TEXT,
  p_preferred_window TEXT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_service_ids TEXT[] DEFAULT NULL,
  p_service_name TEXT DEFAULT NULL,
  p_price_label TEXT DEFAULT NULL,
  p_estimated_minutes INTEGER DEFAULT NULL,
  p_slot_count SMALLINT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT := public.normalize_indian_phone(p_customer_phone);
  v_id UUID;
  v_svc public.services%ROWTYPE;
  v_total_price INTEGER := 0;
  v_total_minutes INTEGER := 0;
  v_svc_count INTEGER := 0;
  v_unique_ids TEXT[];
  v_svc_name TEXT;
  v_price_label TEXT;
  v_slot_count SMALLINT;
BEGIN
  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.';
  END IF;
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.';
  END IF;

  IF p_service_ids IS NOT NULL AND array_length(p_service_ids, 1) > 0 THEN
    SELECT array_agg(DISTINCT sid) INTO v_unique_ids
    FROM unnest(p_service_ids) AS sid
    WHERE btrim(coalesce(sid, '')) <> '';

    SELECT
      count(*)::INTEGER,
      coalesce(sum(price), 0)::INTEGER,
      coalesce(sum(estimated_minutes), 0)::INTEGER
    INTO v_svc_count, v_total_price, v_total_minutes
    FROM public.services
    WHERE id = ANY(v_unique_ids) AND published = TRUE;

    SELECT * INTO v_svc
    FROM public.services
    WHERE id = ANY(v_unique_ids) AND published = TRUE
    ORDER BY sort_order ASC
    LIMIT 1;
  END IF;

  IF v_svc_count = 0 THEN
    SELECT * INTO v_svc FROM public.services WHERE id = p_service_id LIMIT 1;
    IF FOUND THEN
      v_svc_count := 1;
      v_total_price := v_svc.price;
      v_total_minutes := v_svc.estimated_minutes;
    ELSE
      v_total_minutes := GREATEST(15, coalesce(p_estimated_minutes, 60));
    END IF;
  END IF;

  v_svc_name := coalesce(
    nullif(btrim(coalesce(p_service_name, '')), ''),
    CASE WHEN v_svc_count > 1 THEN v_svc.name || ' + ' || (v_svc_count - 1) || ' more' ELSE coalesce(v_svc.name, p_service_id) END
  );
  v_price_label := coalesce(
    nullif(btrim(coalesce(p_price_label, '')), ''),
    CASE WHEN v_total_price > 0 THEN '₹' || trim(to_char(v_total_price, 'FM999,999,990')) ELSE 'Pay at Studio' END
  );
  v_slot_count := GREATEST(1, LEAST(6, coalesce(p_slot_count, ceil(GREATEST(1, v_total_minutes) / 60.0)::SMALLINT)));

  INSERT INTO public.waitlist (
    date, chair, preferred_window, service_id, service_ids, service_name,
    price_label, estimated_minutes, slot_count, customer_name, customer_phone, notes
  ) VALUES (
    p_date,
    p_chair,
    coalesce(nullif(p_preferred_window, ''), 'any'),
    p_service_id,
    v_unique_ids,
    v_svc_name,
    v_price_label,
    GREATEST(15, v_total_minutes),
    v_slot_count,
    btrim(p_customer_name),
    v_phone,
    left(btrim(coalesce(p_notes, '')), 400)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
