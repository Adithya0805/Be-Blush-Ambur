-- ============================================================================
-- STAGING CANDIDATE ONLY — DO NOT PLACE IN supabase/migrations/ UNTIL APPROVED
-- Migration candidate: 015_admin_reschedule_booking.sql
-- Target: PostgreSQL 17 (Supabase hosted) — zero local-test shim dependencies
--
-- Function: public.admin_reschedule_booking (Lock-order hardened)
--
-- Canonical global lock ordering (matches migration 012, confirm, cancel,
-- and create_booking_request_v2 — eliminates expired-hold deadlock inversion):
--   1. Reclaim expired holds globally: `public.bookings` ORDER BY id ASC
--      `FOR UPDATE SKIP LOCKED` -> DELETE `booking_slots` -> UPDATE `bookings`.
--   2. Lock target booking row: `public.bookings` `FOR UPDATE`.
--   3. Lock target slots in ascending hour order: `public.booking_slots`
--      `FOR UPDATE`. Reject if held/confirmed by another booking.
--   4. Replace slots & update booking atomically (full rollback on error).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_reschedule_booking(
  p_booking_id TEXT,
  p_new_date DATE,
  p_new_time SMALLINT,
  p_new_chair TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_svc public.services%ROWTYPE;
  v_settings public.site_settings%ROWTYPE;
  v_chair TEXT;
  v_has_bridal BOOLEAN := FALSE;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_slot_count SMALLINT;
  v_new_start_ms BIGINT;
  v_new_slot_keys TEXT[] := '{}';
  v_hr INTEGER;
  v_slot_status TEXT;
  v_new_expires TIMESTAMPTZ;
  v_conflict_booking_id TEXT;
  v_expired_booking_ids TEXT[];
BEGIN
  -- 1. Authentication & trusted admin authorization
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  -- 2. Reclaim expired holds FIRST using canonical lock order (bookings -> booking_slots)
  SELECT array_agg(id) INTO v_expired_booking_ids
  FROM (
    SELECT b.id
    FROM public.bookings AS b
    WHERE b.status = 'held'
      AND b.expires_at IS NOT NULL
      AND b.expires_at <= now()
    ORDER BY b.id ASC
    FOR UPDATE SKIP LOCKED
  ) AS expired;

  IF v_expired_booking_ids IS NOT NULL AND array_length(v_expired_booking_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots
    WHERE booking_id = ANY(v_expired_booking_ids)
      AND status = 'held';
    UPDATE public.bookings
    SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_booking_ids)
      AND status = 'held';
  END IF;

  -- 3. Lock target booking row (bookings BEFORE booking_slots)
  SELECT * INTO v_booking
  FROM public.bookings AS b
  WHERE b.id = btrim(coalesce(p_booking_id, ''))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_booking.status NOT IN ('held', 'confirmed') THEN
    RAISE EXCEPTION 'Only held or confirmed bookings can be rescheduled (current: %).', v_booking.status
      USING ERRCODE = 'P0001';
  END IF;

  IF v_booking.status = 'held' AND v_booking.expires_at IS NOT NULL AND v_booking.expires_at <= now() THEN
    RAISE EXCEPTION 'Cannot reschedule an expired hold.' USING ERRCODE = 'P0001';
  END IF;

  v_chair := coalesce(nullif(btrim(p_new_chair), ''), v_booking.chair);
  IF v_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid target chair.' USING ERRCODE = '22023';
  END IF;

  -- 4. Preserve exact historical duration & slot_count (never silently clamp); validate resource eligibility
  v_slot_count := GREATEST(1, coalesce(v_booking.slot_count, ceil(GREATEST(1, v_booking.estimated_minutes) / 60.0)::SMALLINT));

  SELECT * INTO v_svc FROM public.services AS s WHERE s.id = v_booking.service_id FOR SHARE;
  IF FOUND THEN
    v_has_bridal := (
      v_svc.id LIKE 'mk-%'
      OR v_svc.id IN ('hd-bridal', 'muhurtham-bridal', 'reception-glam', 'party-event-look')
      OR (lower(v_svc.name) ~ '(bridal|muhurtham|reception|engagement|airbrush|party makeover)'
          AND lower(v_svc.name) NOT LIKE '%pre-bridal%'
          AND lower(v_svc.name) NOT LIKE '%pre bridal%')
    );
    IF v_has_bridal AND v_chair <> 'bridal' THEN
      RAISE EXCEPTION 'Bridal and special-event services require the Bridal Suite.' USING ERRCODE = 'P0001';
    END IF;
    IF NOT v_has_bridal AND v_chair <> 'salon' THEN
      RAISE EXCEPTION 'Regular salon services must be booked on the Salon Chair.' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- 5. Operating hours, holiday, and Asia/Kolkata future-time validation
  SELECT * INTO v_settings FROM public.site_settings WHERE id = 'site';
  IF v_chair = 'bridal' THEN
    v_open_hour := coalesce(v_settings.bridal_open_hour, 4);
    v_close_hour := coalesce(v_settings.bridal_close_hour, 21);
  ELSE
    v_open_hour := coalesce(v_settings.salon_open_hour, 9);
    v_close_hour := coalesce(v_settings.salon_close_hour, 21);
  END IF;

  IF p_new_time < v_open_hour OR (p_new_time + v_slot_count) > v_close_hour THEN
    RAISE EXCEPTION 'Selected time is outside studio operating hours.' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.holidays
    WHERE date = p_new_date AND published = TRUE AND chair_scope IN ('all', v_chair)
  ) THEN
    RAISE EXCEPTION 'Studio is closed on this date for a holiday.' USING ERRCODE = 'P0001';
  END IF;

  v_new_start_ms := (extract(epoch FROM ((p_new_date::TEXT || ' ' || lpad(p_new_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_new_start_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot reschedule to a past time slot.' USING ERRCODE = 'P0001';
  END IF;

  -- 6. Lock target slots in deterministic ascending hour order (never updates another booking row here)
  FOR v_hr IN p_new_time .. (p_new_time + v_slot_count - 1) LOOP
    IF EXISTS (
      SELECT 1 FROM public.blocked_slots
      WHERE date = p_new_date AND time = v_hr AND chair = v_chair
    ) THEN
      RAISE EXCEPTION 'One of the selected hours is blocked by the studio.' USING ERRCODE = 'P0001';
    END IF;

    SELECT bs.booking_id INTO v_conflict_booking_id
    FROM public.booking_slots AS bs
    WHERE bs.date = p_new_date AND bs.time = v_hr AND bs.chair = v_chair
    FOR UPDATE;

    IF FOUND AND v_conflict_booking_id <> v_booking.id THEN
      RAISE EXCEPTION 'Selected target slot is already reserved by another appointment.'
        USING ERRCODE = 'P0001';
    END IF;

    v_new_slot_keys := array_append(
      v_new_slot_keys,
      to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00'
    );
  END LOOP;

  -- 7. Atomic slot replacement (any exception rolls back entire transaction)
  v_slot_status := CASE WHEN v_booking.status = 'confirmed' THEN 'confirmed' ELSE 'held' END;
  v_new_expires := CASE WHEN v_slot_status = 'held' THEN coalesce(v_booking.expires_at, now() + interval '3 hours') ELSE NULL END;

  DELETE FROM public.booking_slots WHERE booking_id = v_booking.id;

  FOR v_hr IN p_new_time .. (p_new_time + v_slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
    VALUES (
      p_new_date,
      v_hr::SMALLINT,
      v_chair,
      to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      v_slot_status,
      v_booking.id,
      v_new_expires
    );
  END LOOP;

  UPDATE public.bookings
  SET date = p_new_date,
      time = p_new_time,
      chair = v_chair,
      slot_key = v_new_slot_keys[1],
      slot_keys = v_new_slot_keys,
      start_epoch_ms = v_new_start_ms,
      expires_at = v_new_expires
  WHERE id = v_booking.id
  RETURNING * INTO v_booking;

  RETURN jsonb_build_object(
    'id', v_booking.id,
    'date', to_char(v_booking.date, 'YYYY-MM-DD'),
    'time', v_booking.time,
    'chair', v_booking.chair,
    'slot_count', v_booking.slot_count,
    'slot_keys', v_booking.slot_keys,
    'estimated_minutes', v_booking.estimated_minutes,
    'price_inr', v_booking.price_inr,
    'service_name', v_booking.service_name,
    'status', v_booking.status
  );
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Selected target slot was just reserved by another request.'
      USING ERRCODE = 'P0001';
END;
$$;

REVOKE ALL ON FUNCTION public.admin_reschedule_booking(TEXT, DATE, SMALLINT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reschedule_booking(TEXT, DATE, SMALLINT, TEXT) TO authenticated;
