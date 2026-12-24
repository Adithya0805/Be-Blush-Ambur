-- ============================================================================
-- STAGING CANDIDATE ONLY — DO NOT PLACE IN supabase/migrations/ UNTIL APPROVED
-- Migration candidate: 014_create_booking_request_v2.sql
-- Target: PostgreSQL 17 (Supabase hosted) — zero local-test shim dependencies
--
-- Versioned booking RPC preserving ALL migration 012 rules plus mandatory
-- per-service customer-accepted snapshots and deterministic FOR SHARE locking.
-- Backward compatible: leaves legacy public.create_booking_request intact and
-- extends public.booking_idempotency with contract_version + base_request_hash
-- so unresolved V1/V2 booking attempts recover safely across flag transitions.
-- ============================================================================

ALTER TABLE public.booking_idempotency
  ADD COLUMN IF NOT EXISTS contract_version TEXT NOT NULL DEFAULT 'v1'
    CHECK (contract_version IN ('v1', 'v2'));

ALTER TABLE public.booking_idempotency
  ADD COLUMN IF NOT EXISTS base_request_hash TEXT;

-- Replace any earlier 14-arg overload cleanly so only one signature exists.
DROP FUNCTION IF EXISTS public.create_booking_request_v2(
  DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, INTEGER, INTEGER, JSONB
);

CREATE OR REPLACE FUNCTION public.create_booking_request_v2(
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
  p_request_hash TEXT DEFAULT NULL,
  p_expected_price_inr INTEGER DEFAULT NULL,
  p_expected_duration_minutes INTEGER DEFAULT NULL,
  p_expected_services JSONB DEFAULT NULL,
  p_base_request_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_idem_key TEXT := nullif(left(btrim(coalesce(p_idempotency_key, '')), 128), '');
  v_req_hash TEXT := nullif(left(btrim(coalesce(p_request_hash, '')), 128), '');
  v_base_req_hash TEXT := nullif(left(btrim(coalesce(p_base_request_hash, '')), 128), '');
  v_idem public.booking_idempotency%ROWTYPE;
  v_orig_version TEXT;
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
  v_exp_item JSONB;
  v_exp_row public.services%ROWTYPE;
  v_exp_count INTEGER;
  v_exp_seen TEXT[] := '{}';
BEGIN
  -- 0. Durable idempotency recovery FIRST (before reading public.services)
  IF v_idem_key IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('idem:' || v_idem_key));
    DELETE FROM public.booking_idempotency WHERE expires_at <= now();

    SELECT * INTO v_idem
    FROM public.booking_idempotency
    WHERE idempotency_key = v_idem_key;

    IF FOUND THEN
      v_orig_version := coalesce(v_idem.contract_version, 'v1');
      IF v_orig_version = 'v1' THEN
        IF v_base_req_hash IS NULL OR coalesce(v_idem.request_hash, '') <> v_base_req_hash THEN
          RAISE EXCEPTION 'Idempotency key conflict: request parameters do not match the original booking attempt.'
            USING ERRCODE = 'P0001';
        END IF;
      ELSIF coalesce(v_idem.request_hash, '') <> coalesce(v_req_hash, '') THEN
        RAISE EXCEPTION 'Idempotency key conflict: request parameters do not match the original booking attempt.'
          USING ERRCODE = 'P0001';
      END IF;

      SELECT * INTO v_existing
      FROM public.bookings
      WHERE id = v_idem.booking_id
      FOR UPDATE;

      IF FOUND THEN
        IF v_existing.status = 'held' AND v_existing.expires_at IS NOT NULL AND v_existing.expires_at <= now() THEN
          DELETE FROM public.booking_slots WHERE booking_id = v_existing.id AND status = 'held';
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

  -- 1. Require accepted snapshots for NEW v2 attempts
  IF p_expected_price_inr IS NULL
     OR p_expected_duration_minutes IS NULL
     OR p_expected_services IS NULL
     OR jsonb_typeof(p_expected_services) <> 'array' THEN
    RAISE EXCEPTION 'Accepted service price, duration, and per-service snapshots are required.'
      USING ERRCODE = '22023';
  END IF;

  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.' USING ERRCODE = '22023';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF length(v_name) < 2 OR length(v_name) > 80 THEN
    RAISE EXCEPTION 'Please enter your full name (2 to 80 characters).' USING ERRCODE = '22023';
  END IF;

  v_phone := public.normalize_indian_phone(p_customer_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.' USING ERRCODE = '22023';
  END IF;

  -- 2. Reclaim expired holds locking bookings FIRST
  SELECT array_agg(id) INTO v_expired_booking_ids
  FROM (
    SELECT b.id FROM public.bookings b
    WHERE b.status = 'held' AND b.expires_at IS NOT NULL AND b.expires_at <= now()
    ORDER BY b.id FOR UPDATE SKIP LOCKED
  ) locked_expired;

  IF v_expired_booking_ids IS NOT NULL AND array_length(v_expired_booking_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots WHERE booking_id = ANY(v_expired_booking_ids) AND status = 'held';
    UPDATE public.bookings SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_booking_ids) AND status = 'held';
  END IF;

  -- 3. Enforce max 2 active holds per phone
  SELECT count(*)::INTEGER INTO v_active_holds
  FROM public.bookings
  WHERE customer_phone = v_phone AND status = 'held' AND (expires_at IS NULL OR expires_at > now());
  IF v_active_holds >= 2 THEN
    RAISE EXCEPTION 'Maximum 2 active holds allowed per phone number.' USING ERRCODE = 'P0001';
  END IF;

  -- 4. Resolve unique requested services
  IF p_service_ids IS NOT NULL AND array_length(p_service_ids, 1) > 0 THEN
    SELECT array_agg(DISTINCT sid ORDER BY sid) INTO v_unique_ids
    FROM unnest(p_service_ids) AS sid
    WHERE btrim(coalesce(sid, '')) <> '';
  ELSE
    v_unique_ids := ARRAY[btrim(coalesce(p_service_id, ''))];
  END IF;

  IF v_unique_ids IS NULL OR array_length(v_unique_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'Selected service is unknown or unpublished.' USING ERRCODE = 'P0001';
  END IF;

  -- 5. Lock ALL requested services in deterministic ascending ID order FOR SHARE
  --    so concurrent catalogue publishing cannot alter rows between aggregate,
  --    per-service snapshot, and primary-service reads inside this transaction.
  PERFORM s.id
  FROM public.services AS s
  WHERE s.id = ANY(v_unique_ids)
  ORDER BY s.id ASC
  FOR SHARE;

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
    RAISE EXCEPTION 'CATALOGUE_CHANGED: One or more selected services are no longer published.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 6. Validate per-service accepted snapshots (catches offsetting price/duration edits)
  v_exp_count := jsonb_array_length(p_expected_services);
  IF v_exp_count <> array_length(v_unique_ids, 1) THEN
    RAISE EXCEPTION 'CATALOGUE_CHANGED: Accepted service snapshot count mismatch.'
      USING ERRCODE = 'P0001';
  END IF;

  FOR v_exp_item IN SELECT value FROM jsonb_array_elements(p_expected_services) LOOP
    IF jsonb_typeof(v_exp_item) <> 'object'
       OR NOT (v_exp_item ? 'id' AND v_exp_item ? 'price' AND v_exp_item ? 'is_onwards' AND v_exp_item ? 'estimated_minutes')
       OR jsonb_typeof(v_exp_item->'id') <> 'string'
       OR jsonb_typeof(v_exp_item->'price') <> 'number'
       OR jsonb_typeof(v_exp_item->'is_onwards') <> 'boolean'
       OR jsonb_typeof(v_exp_item->'estimated_minutes') <> 'number'
       OR (v_exp_item->>'price')::NUMERIC <> trunc((v_exp_item->>'price')::NUMERIC)
       OR (v_exp_item->>'estimated_minutes')::NUMERIC <> trunc((v_exp_item->>'estimated_minutes')::NUMERIC) THEN
      RAISE EXCEPTION 'Invalid per-service snapshot format.' USING ERRCODE = '22023';
    END IF;
    IF (v_exp_item->>'id') = ANY(v_exp_seen) THEN
      RAISE EXCEPTION 'Duplicate service ID in accepted snapshot.' USING ERRCODE = '22023';
    END IF;
    IF NOT ((v_exp_item->>'id') = ANY(v_unique_ids)) THEN
      RAISE EXCEPTION 'CATALOGUE_CHANGED: Accepted snapshot contains an unrequested service ID.'
        USING ERRCODE = 'P0001';
    END IF;
    v_exp_seen := array_append(v_exp_seen, v_exp_item->>'id');

    SELECT * INTO v_exp_row FROM public.services
    WHERE id = (v_exp_item->>'id') AND published = TRUE;
    IF NOT FOUND
       OR v_exp_row.price IS DISTINCT FROM (v_exp_item->>'price')::INTEGER
       OR v_exp_row.is_onwards IS DISTINCT FROM (v_exp_item->>'is_onwards')::BOOLEAN
       OR v_exp_row.estimated_minutes IS DISTINCT FROM (v_exp_item->>'estimated_minutes')::INTEGER THEN
      RAISE EXCEPTION 'CATALOGUE_CHANGED: Service % was updated after selection.', v_exp_item->>'id'
        USING ERRCODE = 'P0001';
    END IF;
  END LOOP;

  IF v_total_price IS DISTINCT FROM p_expected_price_inr
     OR v_total_minutes IS DISTINCT FROM p_expected_duration_minutes THEN
    RAISE EXCEPTION 'CATALOGUE_CHANGED: Aggregate price or duration was updated.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 7. Chair eligibility, 360-minute cap, operating hours, holidays, blocked slots
  IF v_has_bridal AND p_chair <> 'bridal' THEN
    RAISE EXCEPTION 'Bridal and special-event services require the Bridal Suite.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT v_has_bridal AND p_chair <> 'salon' THEN
    RAISE EXCEPTION 'Regular salon services must be booked on the Salon Chair.' USING ERRCODE = 'P0001';
  END IF;

  IF v_total_minutes <= 0 OR v_total_minutes > 360 THEN
    RAISE EXCEPTION 'Online bookings are limited to 360 minutes (6 hours) per appointment.' USING ERRCODE = 'P0001';
  END IF;

  v_db_slot_count := GREATEST(1, ceil(v_total_minutes / 60.0)::SMALLINT);
  IF p_slot_count IS NOT NULL AND p_slot_count < v_db_slot_count THEN
    RAISE EXCEPTION 'Slot count cannot be smaller than required service duration (% slots).', v_db_slot_count USING ERRCODE = 'P0001';
  END IF;
  v_slot_count := v_db_slot_count;

  SELECT * INTO v_svc FROM public.services
  WHERE id = ANY(v_unique_ids) AND published = TRUE
  ORDER BY sort_order ASC LIMIT 1;

  v_svc_name := CASE WHEN v_svc_count > 1 THEN v_svc.name || ' + ' || (v_svc_count - 1) || ' more' ELSE v_svc.name END;
  v_svc_label := U&'\20B9' || trim(to_char(v_total_price, 'FM999,999,990'));

  SELECT * INTO v_settings FROM public.site_settings WHERE id = 'site';
  IF p_chair = 'bridal' THEN
    v_open_hour := coalesce(v_settings.bridal_open_hour, 4);
    v_close_hour := coalesce(v_settings.bridal_close_hour, 21);
  ELSE
    v_open_hour := coalesce(v_settings.salon_open_hour, 9);
    v_close_hour := coalesce(v_settings.salon_close_hour, 21);
  END IF;

  IF p_time < v_open_hour OR (p_time + v_slot_count) > v_close_hour THEN
    RAISE EXCEPTION 'Selected time is outside studio operating hours.' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (SELECT 1 FROM public.holidays WHERE date = p_date AND published = TRUE AND chair_scope IN ('all', p_chair)) THEN
    RAISE EXCEPTION 'Studio is closed on this date for a holiday.' USING ERRCODE = 'P0001';
  END IF;

  v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_start_epoch_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past.' USING ERRCODE = 'P0001';
  END IF;

  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    IF EXISTS (SELECT 1 FROM public.blocked_slots WHERE date = p_date AND time = v_hr AND chair = p_chair) THEN
      RAISE EXCEPTION 'One of the selected hours is blocked by the studio.' USING ERRCODE = 'P0001';
    END IF;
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
      p_date, v_hr::SMALLINT, p_chair,
      to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      'held', v_booking_id, v_expires_at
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
    INSERT INTO public.booking_idempotency (
      idempotency_key, request_hash, base_request_hash, contract_version, booking_id, response_json
    )
    VALUES (
      v_idem_key,
      coalesce(v_req_hash, ''),
      coalesce(v_base_req_hash, v_req_hash, ''),
      'v2',
      v_booking_id,
      v_result
    );
  END IF;

  RETURN v_result;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That time slot was just reserved by another guest. Please pick another hour.'
      USING ERRCODE = 'P0001';
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking_request_v2(DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, INTEGER, INTEGER, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_request_v2(DATE, SMALLINT, TEXT, SMALLINT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, INTEGER, INTEGER, JSONB, TEXT) TO service_role;
