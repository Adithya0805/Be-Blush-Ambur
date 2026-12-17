-- ============================================================================
-- BE BLUSH AMBUR — MULTI-SERVICE & GROUP ID RESOLUTION IN create_booking_request
-- Supports single service IDs, multi-service bag arrays (p_service_ids), and
-- legacy booking group IDs ('hydrafacial', 'hd-bridal', 'bridal-*').
-- ============================================================================

DROP FUNCTION IF EXISTS public.create_booking_request(
  DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, TEXT
);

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
  v_svc RECORD;
  v_total_price INTEGER := 0;
  v_total_minutes INTEGER := 0;
  v_svc_count INTEGER := 0;
  v_svc_label TEXT;
  v_svc_name TEXT;
  v_settings RECORD;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_slot_count SMALLINT;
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

  -- 2. Resolve authoritative service(s) & DB prices
  IF p_service_ids IS NOT NULL AND array_length(p_service_ids, 1) > 0 THEN
    SELECT
      count(*)::INTEGER,
      coalesce(sum(price), 0)::INTEGER,
      coalesce(sum(estimated_minutes), 60)::INTEGER
    INTO v_svc_count, v_total_price, v_total_minutes
    FROM public.services
    WHERE id = ANY(p_service_ids) AND published = TRUE;

    SELECT * INTO v_svc
    FROM public.services
    WHERE id = ANY(p_service_ids) AND published = TRUE
    ORDER BY sort_order ASC
    LIMIT 1;
  END IF;

  IF v_svc.id IS NULL THEN
    SELECT * INTO v_svc
    FROM public.services
    WHERE (id = p_service_id OR booking_service_id = p_service_id)
      AND published = TRUE
    ORDER BY (id = p_service_id) DESC, sort_order ASC
    LIMIT 1;

    IF v_svc.id IS NULL AND p_service_id LIKE 'bridal%' THEN
      SELECT * INTO v_svc
      FROM public.services
      WHERE id = 'mk-hd' AND published = TRUE
      LIMIT 1;
    END IF;

    IF v_svc.id IS NOT NULL THEN
      v_svc_count := 1;
      v_total_price := v_svc.price;
      v_total_minutes := v_svc.estimated_minutes;
    END IF;
  END IF;

  IF v_svc.id IS NULL THEN
    RAISE EXCEPTION 'Selected service is unavailable.';
  END IF;

  v_svc_name := CASE
    WHEN v_svc_count > 1 THEN v_svc.name || ' + ' || (v_svc_count - 1) || ' more'
    ELSE v_svc.name
  END;
  v_svc_label := '₹' || trim(to_char(v_total_price, 'FM999,999,990'));
  v_slot_count := GREATEST(1, LEAST(6, coalesce(p_slot_count, ceil(v_total_minutes / 60.0)::SMALLINT)));

  -- 3. Validate studio hours & holidays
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

  -- Compute IST start epoch ms
  v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_start_epoch_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past.';
  END IF;

  -- 4. Validate blocked_slots for each consecutive hour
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

  -- 5. Insert booking + booking_slots (UNIQUE(date, time, chair) prevents race conditions)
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
