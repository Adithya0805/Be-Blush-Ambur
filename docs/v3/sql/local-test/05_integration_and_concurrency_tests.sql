-- ============================================================================
-- ISOLATED LOCAL POSTGRESQL INTEGRATION & SECURITY TEST SUITE
-- Verifies single-connection transactional, authorization, UTF-8, and
-- recovery guarantees on beblush_studio_test @ 127.0.0.1:55432 ONLY.
-- ============================================================================

\set ON_ERROR_STOP on

DO $$
BEGIN
  IF current_database() <> 'beblush_studio_test'
     OR inet_server_port() <> 55432
     OR (inet_server_addr() IS NOT NULL AND inet_server_addr()::TEXT NOT IN ('127.0.0.1', '::1')) THEN
    RAISE EXCEPTION 'SAFETY ABORT: Target is not local beblush_studio_test on port 55432!';
  END IF;
END $$;

-- Seed synthetic test identities (NO production records)
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin.test@beblush.local'),
  ('22222222-2222-2222-2222-222222222222', 'nonadmin.test@beblush.local')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admins (user_id, email, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin.test@beblush.local', 'owner')
ON CONFLICT (user_id) DO NOTHING;

-- Ensure synthetic base categories & service exist
INSERT INTO public.categories (id, short_label, title, sort_order, published)
VALUES ('skincare', 'Skincare', 'Skin & Facials', 10, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (
  id, category_id, category_label, subgroup_title, name, name_ta,
  price, price_display, is_onwards, booking_service_id, estimated_minutes,
  is_regular_essential, is_effective_pick, published, sort_order
) VALUES (
  'it-hydra', 'skincare', 'Skincare', 'Facials',
  'IT Hydra Facial', 'ஐடி ஹைட்ரா ஃபேஷியல்',
  1500, '₹1,500', FALSE, 'hydrafacial', 60, TRUE, FALSE, TRUE, 10
) ON CONFLICT (id) DO NOTHING;

-- TEST 1: Authorized admin publish + Tamil UTF-8 round-trip + durable idempotency
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

DO $$
DECLARE
  v_rev TEXT;
  v_res1 JSONB;
  v_res2 JSONB;
  v_name_ta TEXT;
BEGIN
  SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    INTO v_rev FROM public.services WHERE id = 'it-hydra';

  v_res1 := public.admin_publish_catalogue_changes(
    'catpub_it_001',
    jsonb_build_array(jsonb_build_object(
      'kind', 'update',
      'id', 'it-hydra',
      'expected', jsonb_build_object(
        'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'ஐடி ஹைட்ரா ஃபேஷியல்',
        'price', 1500, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10, 'revision_token', v_rev
      ),
      'after', jsonb_build_object(
        'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'புதுப்பிக்கப்பட்ட ஃபேஷியல்',
        'price', 1800, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10
      )
    ))
  );

  IF (v_res1->>'affected_count')::INT <> 1 THEN
    RAISE EXCEPTION 'FAIL TEST 1: Expected affected_count=1';
  END IF;

  -- Retry same request_id returns committed response (durable publishing idempotency)
  v_res2 := public.admin_publish_catalogue_changes(
    'catpub_it_001',
    jsonb_build_array(jsonb_build_object(
      'kind', 'update',
      'id', 'it-hydra',
      'expected', jsonb_build_object(
        'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'ஐடி ஹைட்ரா ஃபேஷியல்',
        'price', 1500, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10, 'revision_token', v_rev
      ),
      'after', jsonb_build_object(
        'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'புதுப்பிக்கப்பட்ட ஃபேஷியல்',
        'price', 1800, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10
      )
    ))
  );

  IF v_res1 <> v_res2 THEN
    RAISE EXCEPTION 'FAIL TEST 10: Durable idempotency returned different payload';
  END IF;

  SELECT name_ta INTO v_name_ta FROM public.services WHERE id = 'it-hydra';
  IF v_name_ta <> 'புதுப்பிக்கப்பட்ட ஃபேஷியல்' THEN
    RAISE EXCEPTION 'FAIL TAMIL UTF-8: Expected Tamil name persisted';
  END IF;

  RAISE NOTICE 'PASS: TEST 1 (admin publish), TEST 10 (durable publish idempotency), Tamil UTF-8';
END $$;

-- TEST 5: Stale revision rejection & TEST 4: Invalid JSON rejection
DO $$
BEGIN
  BEGIN
    PERFORM public.admin_publish_catalogue_changes('catpub_it_badjson', '[{"kind":"delete","id":"it-hydra"}]'::JSONB);
    RAISE EXCEPTION 'FAIL TEST 4: delete kind should have been rejected';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    RAISE NOTICE 'PASS: TEST 4 (invalid JSON / delete rejected with 22023)';
  END;

  BEGIN
    PERFORM public.admin_publish_catalogue_changes(
      'catpub_it_stale',
      jsonb_build_array(jsonb_build_object(
        'kind', 'update',
        'id', 'it-hydra',
        'expected', jsonb_build_object(
          'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
          'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'OLD',
          'price', 1500, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
          'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
          'published', true, 'sort_order', 10, 'revision_token', '2020-01-01T00:00:00.000000Z'
        ),
        'after', jsonb_build_object(
          'id', 'it-hydra', 'category_id', 'skincare', 'category_label', 'Skincare',
          'subgroup_title', 'Facials', 'name', 'IT Hydra Facial', 'name_ta', 'NEW',
          'price', 2000, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
          'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
          'published', true, 'sort_order', 10
        )
      ))
    );
    RAISE EXCEPTION 'FAIL TEST 5: stale revision should have been rejected';
  EXCEPTION WHEN SQLSTATE '40001' THEN
    RAISE NOTICE 'PASS: TEST 5 (stale microsecond revision rejected with 40001)';
  END;
END $$;

-- TEST 3: Unauthorized authenticated user rejected (42501)
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
DO $$
BEGIN
  BEGIN
    PERFORM public.admin_publish_catalogue_changes('catpub_it_unauth', '[]'::JSONB);
    RAISE EXCEPTION 'FAIL TEST 3: non-admin should have been rejected';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: TEST 3 (unauthorized authenticated user rejected with 42501)';
  END;
END $$;

-- TEST 2: Anonymous role rejected (permission denied)
RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', false);
DO $$
BEGIN
  BEGIN
    PERFORM public.admin_publish_catalogue_changes('catpub_it_anon', '[]'::JSONB);
    RAISE EXCEPTION 'FAIL TEST 2: anon should have been rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: TEST 2 (anonymous role rejected by EXECUTE revoke)';
  END;
END $$;

-- TEST 12 & 13: Booking V2 acknowledgement check + lost-response recovery
RESET ROLE;
SET ROLE service_role;
DO $$
DECLARE
  v_tomorrow DATE := (now() AT TIME ZONE 'Asia/Kolkata')::DATE + 2;
  v_b1 JSONB;
  v_b2 JSONB;
BEGIN
  -- Wrong expected price must raise P0001 CATALOGUE_CHANGED
  BEGIN
    PERFORM public.create_booking_request_v2(
      v_tomorrow, 11::SMALLINT, 'salon', 1::SMALLINT, 'it-hydra',
      'Synthetic Guest', '9000012345', '', ARRAY['it-hydra'],
      'idem_it_mismatch_001', 'hash_mismatch',
      1500, 60, jsonb_build_array(jsonb_build_object(
        'id', 'it-hydra', 'price', 1500, 'is_onwards', false, 'estimated_minutes', 60
      ))
    );
    RAISE EXCEPTION 'FAIL TEST 12: stale price should have been rejected';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    RAISE NOTICE 'PASS: TEST 12 (Booking V2 rejected unacknowledged price change with P0001)';
  END;

  -- Valid booking at current 1800 price
  v_b1 := public.create_booking_request_v2(
    v_tomorrow, 11::SMALLINT, 'salon', 1::SMALLINT, 'it-hydra',
    'Synthetic Guest', '9000012345', '', ARRAY['it-hydra'],
    'idem_it_recover_001', 'hash_recover_001',
    1800, 60, jsonb_build_array(jsonb_build_object(
      'id', 'it-hydra', 'price', 1800, 'is_onwards', false, 'estimated_minutes', 60
    ))
  );

  -- Modify service price afterwards
  UPDATE public.services SET price = 2500, price_display = '₹2,500' WHERE id = 'it-hydra';

  -- Retry with original idempotency key MUST return original booking at ₹1,800
  v_b2 := public.create_booking_request_v2(
    v_tomorrow, 11::SMALLINT, 'salon', 1::SMALLINT, 'it-hydra',
    'Synthetic Guest', '9000012345', '', ARRAY['it-hydra'],
    'idem_it_recover_001', 'hash_recover_001',
    1800, 60, jsonb_build_array(jsonb_build_object(
      'id', 'it-hydra', 'price', 1800, 'is_onwards', false, 'estimated_minutes', 60
    ))
  );

  IF v_b1->>'id' <> v_b2->>'id' OR v_b2->>'price_label' <> '₹1,800' THEN
    RAISE EXCEPTION 'FAIL TEST 13: Lost-response recovery failed or changed price';
  END IF;

  RAISE NOTICE 'PASS: TEST 11 (historical price preserved) & TEST 13 (lost-response recovery)';
END $$;

-- TEST 14: Atomic admin reschedule (valid move + failed move preserves original slots)
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
DO $$
DECLARE
  v_tomorrow DATE := (now() AT TIME ZONE 'Asia/Kolkata')::DATE + 2;
  v_bk_id TEXT;
  v_res JSONB;
  v_slot_time INT;
BEGIN
  SELECT id INTO v_bk_id FROM public.bookings WHERE customer_phone = '9000012345' ORDER BY created_at DESC LIMIT 1;
  v_res := public.admin_reschedule_booking(v_bk_id, v_tomorrow, 14::SMALLINT, 'salon');
  IF (v_res->>'time')::INT <> 14 THEN
    RAISE EXCEPTION 'FAIL TEST 14: Expected reschedule to 14:00';
  END IF;

  -- Failed reschedule (outside operating hours) must preserve hour 14
  BEGIN
    PERFORM public.admin_reschedule_booking(v_bk_id, v_tomorrow, 22::SMALLINT, 'salon');
    RAISE EXCEPTION 'FAIL TEST 14b: Out-of-hours reschedule should fail';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    NULL;
  END;

  SELECT time INTO v_slot_time FROM public.booking_slots WHERE booking_id = v_bk_id;
  IF v_slot_time <> 14 THEN
    RAISE EXCEPTION 'FAIL TEST 14b: Original slot was not preserved on failed reschedule';
  END IF;
  RAISE NOTICE 'PASS: TEST 14 (atomic reschedule & failure preservation)';
END $$;

RESET ROLE;
