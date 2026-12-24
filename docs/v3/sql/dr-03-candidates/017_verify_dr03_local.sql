-- ============================================================================
-- DR-03.1 ISOLATED LOCAL VERIFICATION SCRIPT (NON-DESTRUCTIVE — ROLLBACK)
-- Target MUST be: beblush_studio_test @ 127.0.0.1:55432 (UTF8)
-- Every negative assertion matches exact SQLSTATE AND expected message text so
-- a test's own RAISE EXCEPTION 'FAIL: ...' can NEVER be swallowed silently.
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
  v_state TEXT;
  v_price BIGINT;
  v_test_date DATE := (now() AT TIME ZONE 'Asia/Kolkata')::DATE + 10;
BEGIN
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

  -- 1. Non-admin rejection (exact SQLSTATE 42501 + message)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_uid::TEXT, 'role', 'authenticated')::TEXT, true);
  BEGIN
    PERFORM public.admin_lookup_or_register_customer('9000099001', 'NonAdmin');
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: non-admin should be rejected';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> '42501' OR v_err NOT LIKE '%Administrator access required%' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected error (state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  -- 2. Admin context: non-destructive customer registration
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_uid::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_lookup_or_register_customer('+91 90000 99001', 'Original Name');
  IF v_res->>'status' <> 'created' THEN RAISE EXCEPTION 'TEST_ASSERT_FAILED: expected created, got %', v_res; END IF;

  v_res2 := public.admin_lookup_or_register_customer('9000099001', 'Overwrite Attempt');
  IF (v_res2->'customer'->>'name') <> 'Original Name' OR (v_res2->>'already_existed')::BOOLEAN IS NOT TRUE THEN
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: silent overwrite occurred: %', v_res2;
  END IF;

  -- 3. Mixed salon + bridal rejection (exact SQLSTATE 22023 + MIXED_RESOURCE_NOT_SUPPORTED)
  BEGIN
    PERFORM public.admin_register_visit_atomic(
      'dr03-req-mixed-001', 'walkin', 'scheduled', '9000099001', 'Original Name',
      ARRAY['dr03-facial', 'mk-dr03-bridal'], 'salon', v_test_date, 10
    );
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: mixed resource must be rejected';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> '22023' OR v_err NOT LIKE '%MIXED_RESOURCE_NOT_SUPPORTED%' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected error (state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  -- 4. Multi-service scheduled visit (unpaid by default, exact paise, slot_count=2)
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
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected payload: %', v_res;
  END IF;

  -- 5. Exact idempotent replay
  v_res2 := public.admin_register_visit_atomic(
    'dr03-req-multi-001', 'whatsapp', 'scheduled', '9000099001', 'Original Name',
    ARRAY['dr03-facial', 'dr03-thread'], 'salon', v_test_date, 11, 'Synthetic DR03 test', 12550
  );
  IF (v_res2->>'visit_id') <> (v_res->>'visit_id') THEN
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: idempotent replay created new visit_id';
  END IF;

  -- 6. Mismatched notes in idempotency replay must reject
  BEGIN
    PERFORM public.admin_register_visit_atomic(
      'dr03-req-multi-001', 'whatsapp', 'scheduled', '9000099001', 'Original Name',
      ARRAY['dr03-facial', 'dr03-thread'], 'salon', v_test_date, 11, 'Modified notes', 12550
    );
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: idempotency mismatch must reject';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> '22023' OR v_err NOT LIKE '%Idempotency key conflict%' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected error (state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  -- 7. Historical snapshot preservation after service price change
  UPDATE public.services SET price = 2500 WHERE id = 'dr03-facial';
  SELECT unit_price_paise INTO v_price FROM public.visit_items WHERE visit_id = v_visit_id AND service_id = 'dr03-facial';
  IF v_price <> 180000 THEN
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: historical snapshot mutated: %', v_price;
  END IF;

  -- 8. Payment rejected BEFORE completion (exact message check)
  BEGIN
    PERFORM public.admin_confirm_visit_payment(v_visit_id, 'upi', 177450);
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: payment before completion must reject';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> 'P0001' OR v_err NOT LIKE '%PAYMENT_REQUIRES_COMPLETION%' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected error (state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  -- 9. Complete visit via lifecycle RPC, then confirm payment, then verify retry conflict
  PERFORM public.admin_transition_visit_lifecycle(v_visit_id, 'completed');
  v_res := public.admin_confirm_visit_payment(v_visit_id, 'upi', 177450);
  IF (v_res->>'payment_status') <> 'paid' OR (v_res->>'paid_amount_paise')::BIGINT <> 177450 THEN
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: payment mismatch: %', v_res;
  END IF;

  BEGIN
    PERFORM public.admin_confirm_visit_payment(v_visit_id, 'cash', 177450);
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: conflicting payment method retry must reject';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> '22023' OR v_err NOT LIKE '%PAYMENT_RETRY_CONFLICT%' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: unexpected error (state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  -- 10. Cancelled + paid CHECK constraint (exact SQLSTATE 23514)
  BEGIN
    UPDATE public.visits SET lifecycle_status = 'cancelled' WHERE id = v_visit_id;
    RAISE EXCEPTION 'TEST_ASSERT_FAILED: cancelled + paid check did not trigger';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_state = RETURNED_SQLSTATE, v_err = MESSAGE_TEXT;
    IF v_state <> '23514' THEN
      RAISE EXCEPTION 'TEST_ASSERT_FAILED: expected check_violation 23514 (got state=%, msg=%)', v_state, v_err;
    END IF;
  END;

  RAISE NOTICE 'DR-03.1 LOCAL VERIFICATION PASSED (exact SQLSTATE + message checks, rollback tx).';
END $$;

ROLLBACK;
