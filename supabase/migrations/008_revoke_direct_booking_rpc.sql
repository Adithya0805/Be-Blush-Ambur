-- ============================================================================
-- BE BLUSH AMBUR — MIGRATION 008: CLOSE TURNSTILE BYPASS ON create_booking_request
-- 1. Revoke EXECUTE on EVERY overload of create_booking_request from PUBLIC,
--    anon, and authenticated; grant EXECUTE to service_role only.
-- 2. Provide atomic admin_create_walkin_booking RPC gated by is_studio_admin().
-- ============================================================================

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

CREATE OR REPLACE FUNCTION public.admin_create_walkin_booking(
  p_date DATE,
  p_time SMALLINT,
  p_chair TEXT,
  p_slot_count SMALLINT,
  p_service_id TEXT,
  p_service_name TEXT,
  p_price_label TEXT,
  p_estimated_minutes INTEGER,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT '',
  p_source TEXT DEFAULT 'walkin',
  p_waitlist_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT;
  v_name TEXT;
  v_slot_count SMALLINT;
  v_hr INTEGER;
  v_booking_id TEXT;
  v_ref_code TEXT;
  v_pass_key TEXT;
  v_slot_key TEXT;
  v_slot_keys TEXT[] := '{}';
  v_start_epoch_ms BIGINT;
BEGIN
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF length(v_name) < 2 THEN
    RAISE EXCEPTION 'Please enter customer name.';
  END IF;

  v_phone := public.normalize_indian_phone(p_customer_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.';
  END IF;

  v_slot_count := GREATEST(1, LEAST(6, coalesce(p_slot_count, 1)));
  v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;

  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    v_slot_keys := array_append(v_slot_keys, to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00');
  END LOOP;

  v_slot_key := v_slot_keys[1];
  v_booking_id := 'bk_' || to_char(p_date, 'YYYYMMDD') || '_' || lpad(p_time::TEXT, 2, '0') || '_' || substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 8);
  v_ref_code := 'BB-' || to_char(p_date, 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 4));
  v_pass_key := v_ref_code || '_' || v_phone;

  INSERT INTO public.bookings (
    id, reference_code, pass_key, chair, date, time, slot_count,
    slot_key, slot_keys, estimated_minutes, start_epoch_ms,
    service_id, service_name, price_inr, price_label,
    customer_name, customer_phone, notes, status, source, payment_terms
  ) VALUES (
    v_booking_id, v_ref_code, v_pass_key, p_chair, p_date, p_time, v_slot_count,
    v_slot_key, v_slot_keys, GREATEST(15, coalesce(p_estimated_minutes, 60)), v_start_epoch_ms,
    p_service_id, btrim(p_service_name), 0, btrim(p_price_label),
    v_name, v_phone, left(btrim(coalesce(p_notes, '')), 400), 'confirmed',
    CASE WHEN p_source = 'waitlist' THEN 'waitlist' ELSE 'walkin' END,
    'pay_at_studio'
  );

  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id)
    VALUES (
      p_date,
      v_hr::SMALLINT,
      p_chair,
      to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      'confirmed',
      v_booking_id
    );
  END LOOP;

  IF p_waitlist_id IS NOT NULL THEN
    UPDATE public.waitlist SET status = 'booked' WHERE id = p_waitlist_id;
  END IF;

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
    'estimated_minutes', GREATEST(15, coalesce(p_estimated_minutes, 60)),
    'start_epoch_ms', v_start_epoch_ms,
    'service_id', p_service_id,
    'service_name', btrim(p_service_name),
    'price_label', btrim(p_price_label),
    'customer_name', v_name,
    'customer_phone', v_phone,
    'notes', left(btrim(coalesce(p_notes, '')), 400),
    'status', 'confirmed',
    'source', CASE WHEN p_source = 'waitlist' THEN 'waitlist' ELSE 'walkin' END,
    'payment_terms', 'pay_at_studio'
  );
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That time slot is already booked.';
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_walkin_booking(
  DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, UUID
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_walkin_booking(
  DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, UUID
) TO authenticated, service_role;
