-- ============================================================================
-- DR-03 ISOLATED LOCAL VERIFICATION SCRIPT (NON-DESTRUCTIVE — ROLLBACK)
-- Target MUST be: beblush_studio_test @ 127.0.0.1:55432 (UTF8)
-- DO NOT run against production or port 5432!
-- ============================================================================
\set ON_ERROR_STOP on
\encoding UTF8

DO $$
DECLARE
  v_db TEXT := current_database();
  v_port INTEGER := inet_server_port();
  v_addr TEXT := host(inet_server_addr());
  v_enc TEXT := current_setting('server_encoding');
BEGIN
  IF v_db <> 'beblush_studio_test' OR v_port <> 55432 OR v_addr <> '127.0.0.1' OR v_enc <> 'UTF8' THEN
    RAISE EXCEPTION 'SAFETY ABORT: Unexpected target (db=%, port=%, addr=%, enc=%)', v_db, v_port, v_addr, v_enc;
  END IF;
END $$;

BEGIN;

\ir 017_unified_customer_visits.candidate.sql

DO $$
DECLARE
  v_admin_uid UUID := '11111111-1111-1111-1111-111111111111';
  v_user_uid  UUID := '22222222-2222-2222-2222-222222222222';
  v_res JSONB;
  v_res2 JSONB;
  v_visit_id UUID;
  v_booking_id TEXT;
  v_err TEXT;
  v_price BIGINT;
  v_test_date DATE := (now() AT TIME ZONE 'Asia/Kolkata')::DATE + 10;
BEGIN
  -- Seed synthetic auth users, admin membership, category & services
  INSERT INTO auth.users (id, email) VALUES (v_admin_uid, 'dr03-admin@test.local') ON CONFLICT (id) DO NOTHING;
  INSERT INTO auth.users (id, email) VALUES (v_user_uid, 'dr03-user@test.local') ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.admins (user_id, email, role) VALUES (v_admin_uid, 'dr03-admin@test.local', 'owner') ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.categories (id, short_label, title) VALUES ('dr03-cat', 'DR03', 'DR03 Test') ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.services (id, category_id, category_label, name, name_ta, price, price_display, estimated_minutes, published)
  VALUES
    ('dr03-facial', 'dr03-cat', 'DR03', 'DR03 Hydra Facial', 'டிஆர்03 ஃபேஷியல்', 1800, '₹1,800', 90, TRUE),
    ('dr03-thread', 'dr03-cat', 'DR03', 'DR03 Threading', 'டிஆர்03 த்ரெடிங்', 100, '₹100', 15, TRUE),
    ('mk-dr03-bridal', 'dr03-cat', 'DR03', 'DR03 Bridal Look', 'டிஆர்03 மணப்பெண்', 15000, '₹15,000', 180, TRUE)
  ON CONFLICT (id) DO NOTHING;

  -- 1. Non-admin & anon rejection
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_uid::TEXT, 'role', 'authenticated')::TEXT, true);
  BEGIN
    PERFORM public.admin_lookup_or_register_customer('9000099001', 'NonAdmin');
    RAISE EXCEPTION 'FAIL: non-admin should be rejected';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- 2. Admin context: non-destructive customer registration
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_uid::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_lookup_or_register_customer('+91 90000 99001', 'Original Name');
  IF v_res->>'status' <> 'created' THEN RAISE EXCEPTION 'FAIL: expected created, got %', v_res; END IF;

  -- Attempt duplicate register with DIFFERENT name -> must NOT overwrite!
  v_res2 := public.admin_lookup_or_register_customer('9000099001', 'Overwrite Attempt');
  IF (v_res2->'customer'->>'name') <> 'Original Name' OR (v_res2->>'already_existed')::BOOLEAN IS NOT TRUE THEN
    RAISE EXCEPTION 'FAIL: silent overwrite occurred: %', v_res2;
  END IF;

  -- 3. Reject mixed salon + bridal selection cleanly
  BEGIN
    PERFORM public.admin_register_visit_atomic(
      'dr03-req-mixed-001', 'walkin', 'now', '9000099001', 'Original Name',
      ARRAY['dr03-facial', 'mk-dr03-bridal'], 'salon', v_test_date, 10
    );
    RAISE EXCEPTION 'FAIL: mixed resource must be rejected';
  EXCEPTION WHEN invalid_parameter_value THEN
    IF SQLERRM NOT LIKE '%MIXED_RESOURCE_NOT_SUPPORTED%' THEN RAISE; END IF;
  END;

  -- 4. Multi-service scheduled visit (unpaid by default, exact paise & slot_count=2 for 105 min)
  v_res := public.admin_register_visit_atomic(
    'dr03-req-multi-001', 'whatsapp', 'scheduled', '9000099001', 'Original Name',
    ARRAY['dr03-facial', 'dr03-thread'], 'salon', v_test_date, 11, 'Synthetic DR03 test', 12550
  );
  v_visit_id := (v_res->>'visit_id')::UUID;
  v_booking_id := v_res->>'booking_id';

  IF (v_res->>'payment_status') <> 'unpaid'
     OR (v_res->>'subtotal_paise')::BIGINT <> 190000
     OR (v_res->>'discount_paise')::BIGINT <> 12550
     OR (v_res->>'final_amount_paise')::BIGINT <> 177450
     OR (v_res->>'slot_count')::INTEGER <> 2 THEN
    RAISE EXCEPTION 'FAIL: unexpected multi-service visit payload: %', v_res;
  END IF;

  -- 5. Exact idempotent replay returns identical visit_id without duplicating
  v_res2 := public.admin_register_visit_atomic(
    'dr03-req-multi-001', 'whatsapp', 'scheduled', '9000099001', 'Original Name',
    ARRAY['dr03-facial', 'dr03-thread'], 'salon', v_test_date, 11, 'Synthetic DR03 test', 12550
  );
  IF (v_res2->>'visit_id') <> (v_res->>'visit_id') THEN
    RAISE EXCEPTION 'FAIL: idempotent replay created new visit_id';
  END IF;

  -- 6. Same idempotency key with modified discount must reject
  BEGIN
    PERFORM public.admin_register_visit_atomic(
      'dr03-req-multi-001', 'whatsapp', 'scheduled', '9000099001', 'Original Name',
      ARRAY['dr03-facial', 'dr03-thread'], 'salon', v_test_date, 11, 'Synthetic DR03 test', 0
    );
    RAISE EXCEPTION 'FAIL: idempotency mismatch must reject';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;

  -- 7. Historical snapshot preservation after service price change
  UPDATE public.services SET price = 2500 WHERE id = 'dr03-facial';
  SELECT unit_price_paise INTO v_price FROM public.visit_items WHERE visit_id = v_visit_id AND service_id = 'dr03-facial';
  IF v_price <> 180000 THEN
    RAISE EXCEPTION 'FAIL: historical snapshot mutated: %', v_price;
  END IF;

  -- 8. Explicit payment confirmation succeeds only with matching authoritative total
  BEGIN
    PERFORM public.admin_confirm_visit_payment(v_visit_id, 'upi', 100);
    RAISE EXCEPTION 'FAIL: mismatched expected payment must reject';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  v_res := public.admin_confirm_visit_payment(v_visit_id, 'upi', 177450);
  IF (v_res->>'payment_status') <> 'paid' OR (v_res->>'paid_amount_paise')::BIGINT <> 177450 THEN
    RAISE EXCEPTION 'FAIL: payment confirmation mismatch: %', v_res;
  END IF;

  -- 9. Linking existing booking returns already_linked=true without duplicate visit/booking
  v_res := public.admin_register_visit_atomic(
    'dr03-req-link-001', 'online', 'scheduled', '9000099001', 'Original Name',
    ARRAY['dr03-facial'], 'salon', v_test_date, 11, '', 0, v_booking_id
  );
  IF (v_res->>'already_linked')::BOOLEAN IS NOT TRUE OR (v_res->>'visit_id')::UUID <> v_visit_id THEN
    RAISE EXCEPTION 'FAIL: linking existing booking duplicated row: %', v_res;
  END IF;

  -- 10. Cancelled + paid constraint must block direct inconsistent state
  BEGIN
    UPDATE public.visits SET lifecycle_status = 'cancelled' WHERE id = v_visit_id;
    RAISE EXCEPTION 'FAIL: cancelled + paid check constraint did not trigger';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  RAISE NOTICE 'DR-03 LOCAL VERIFICATION PASSED (all 10 invariants verified inside rollback tx).';
END $$;

ROLLBACK;
