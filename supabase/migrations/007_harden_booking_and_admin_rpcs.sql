-- ============================================================================
-- BE BLUSH AMBUR — MIGRATION 007: HARDEN BOOKING, RESCHEDULE, HOLD CAP & ADMIN RPCs
-- 1. Strict service validation (reject unknown/unpublished) & DB-authoritative slot_count
-- 2. Max 2 active holds per phone number
-- 3. Atomic admin_confirm_booking & admin_reject_booking RPCs
-- ============================================================================

-- 1. Hardened create_booking_request
CREATE OR REPLACE FUNCTION public.create_booking_request(
  p_date DATE,
  p_time SMALLINT,
  p_chair TEXT,
  p_slot_count SMALLINT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_service_ids TEXT[] DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT;
  v_name TEXT;
  v_svc public.services%ROWTYPE;
  v_unique_ids TEXT[];
  v_total_price INTEGER := 0;
  v_total_minutes INTEGER := 0;
  v_svc_count INTEGER := 0;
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
BEGIN
  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF length(v_name) < 2 THEN
    RAISE EXCEPTION 'Please enter your full name.';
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

  -- 3. Strict service validation (never allow unknown or unpublished service IDs)
  IF p_service_ids IS NOT NULL AND array_length(p_service_ids, 1) > 0 THEN
    SELECT array_agg(DISTINCT s_id) INTO v_unique_ids
    FROM unnest(p_service_ids) AS s_id
    WHERE btrim(coalesce(s_id, '')) <> '';

    IF v_unique_ids IS NULL OR cardinality(v_unique_ids) = 0 THEN
      RAISE EXCEPTION 'Selected service is unavailable.';
    END IF;

    SELECT
      count(*)::INTEGER,
      coalesce(sum(price), 0)::INTEGER,
      coalesce(sum(estimated_minutes), 0)::INTEGER
    INTO v_svc_count, v_total_price, v_total_minutes
    FROM public.services
    WHERE id = ANY(v_unique_ids) AND published = TRUE;

    IF v_svc_count <> cardinality(v_unique_ids) THEN
      RAISE EXCEPTION 'One or more selected services are unknown or unpublished.';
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
  END IF;

  -- 4. Calculate slot_count from DB durations; never accept a smaller value from browser
  v_db_slot_count := GREATEST(1, LEAST(6, ceil(GREATEST(1, v_total_minutes) / 60.0)::SMALLINT));
  IF p_slot_count IS NOT NULL AND p_slot_count < v_db_slot_count THEN
    RAISE EXCEPTION 'Slot count cannot be smaller than required service duration (% slots).', v_db_slot_count;
  END IF;
  v_slot_count := GREATEST(v_db_slot_count, LEAST(6, coalesce(p_slot_count, v_db_slot_count)));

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
    v_slot_key, v_slot_keys, LEAST(480, v_total_minutes), v_start_epoch_ms,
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

  RETURN jsonb_build_object(
    'id', v_booking_id,
    'reference_code', v_ref_code,
    'pass_key', v_pass_key,
    'chair', p_chair,
    'date', to_char(p_date, 'YYYY-MM-DD'),
    'time', p_time,
    'slot_count', v_slot_count,
    'slot_key', v_slot_key,
    'slot_keys', v_slot_keys,
    'estimated_minutes', LEAST(480, v_total_minutes),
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
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That time slot was just reserved by another guest. Please pick another hour.';
END;
$$;

-- 2. Hardened reschedule_booking_pass (validates published service, DB duration slot_count, & studio hours)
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
  v_svc public.services%ROWTYPE;
  v_settings public.site_settings%ROWTYPE;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_db_slot_count SMALLINT;
  v_slot_count SMALLINT;
  v_new_start_ms BIGINT;
  v_new_slot_keys TEXT[] := '{}';
  v_hr INTEGER;
  v_slot_status TEXT;
  v_new_expires TIMESTAMPTZ;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RAISE EXCEPTION 'Invalid booking reference or phone.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking pass not found.';
  END IF;

  IF v_row.status NOT IN ('held', 'confirmed') THEN
    RAISE EXCEPTION 'Only active bookings can be rescheduled.';
  END IF;

  IF v_row.start_epoch_ms - (extract(epoch FROM now()) * 1000)::BIGINT < 7200000 THEN
    RAISE EXCEPTION 'Online rescheduling closes 2 hours before the appointment.';
  END IF;

  SELECT * INTO v_svc
  FROM public.services
  WHERE id = v_row.service_id AND published = TRUE
  LIMIT 1;

  IF v_svc.id IS NULL THEN
    RAISE EXCEPTION 'Selected service is no longer available for online reschedule.';
  END IF;

  v_db_slot_count := GREATEST(1, LEAST(6, ceil(GREATEST(1, v_row.estimated_minutes, v_svc.estimated_minutes) / 60.0)::SMALLINT));
  v_slot_count := GREATEST(v_row.slot_count, v_db_slot_count);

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

  -- Release expired holds inline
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

-- 3. Single atomic admin-only Confirm & Reject functions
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

CREATE OR REPLACE FUNCTION public.admin_reject_booking(p_booking_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.bookings%ROWTYPE;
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

  DELETE FROM public.booking_slots WHERE booking_id = p_booking_id;

  UPDATE public.bookings
  SET status = 'rejected', expires_at = NULL
  WHERE id = p_booking_id;

  RETURN TRUE;
END;
$$;
