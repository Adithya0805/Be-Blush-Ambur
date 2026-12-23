-- ============================================================================
-- ISOLATED LOCAL POSTGRESQL VERIFICATION OF STAGING CANDIDATES 013–016
-- Runs inside BEGIN; ... ROLLBACK; on 127.0.0.1:55432 / beblush_studio_test.
-- Verifies function security metadata, grants, restricted-role access, and
-- confirms candidate 016 blocks direct admin table writes while RPC succeeds.
-- ============================================================================

\set ON_ERROR_STOP on

DO $$
BEGIN
  IF current_database() <> 'beblush_studio_test'
     OR inet_server_port() IS DISTINCT FROM 55432
     OR inet_server_addr() IS NULL
     OR host(inet_server_addr()) NOT IN ('127.0.0.1', '::1')
     OR current_setting('server_encoding') <> 'UTF8' THEN
    RAISE EXCEPTION 'SAFETY ABORT: Target is not local beblush_studio_test:55432 UTF8!';
  END IF;
END $$;

BEGIN;

-- 1. Verify SECURITY DEFINER, hardened search_path, and exact privilege matrix
DO $$
DECLARE
  v_fn RECORD;
BEGIN
  FOR v_fn IN
    SELECT p.proname, p.prosecdef, coalesce(array_to_string(p.proconfig, ','), '') AS cfg
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'admin_publish_catalogue_changes',
        'create_booking_request_v2',
        'admin_reschedule_booking'
      )
  LOOP
    IF NOT v_fn.prosecdef THEN
      RAISE EXCEPTION 'FAIL: % must be SECURITY DEFINER', v_fn.proname;
    END IF;
    IF v_fn.cfg NOT LIKE '%search_path=public, pg_temp%' THEN
      RAISE EXCEPTION 'FAIL: % missing hardened search_path (got %)', v_fn.proname, v_fn.cfg;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.proname IN ('admin_publish_catalogue_changes','create_booking_request_v2','admin_reschedule_booking')) <> 3 THEN
    RAISE EXCEPTION 'FAIL: One or more staging candidate RPCs are missing';
  END IF;

  IF has_function_privilege('anon', 'public.admin_publish_catalogue_changes(text, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon must NOT execute admin_publish_catalogue_changes';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.admin_publish_catalogue_changes(text, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated must be able to invoke admin_publish_catalogue_changes (checked internally)';
  END IF;
  IF has_function_privilege('anon', 'public.admin_reschedule_booking(text, date, smallint, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon must NOT execute admin_reschedule_booking';
  END IF;
  IF has_function_privilege('anon', 'public.create_booking_request_v2(date, smallint, text, smallint, text, text, text, text, text[], text, text, integer, integer, jsonb)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.create_booking_request_v2(date, smallint, text, smallint, text, text, text, text, text[], text, text, integer, integer, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon/authenticated must NOT execute create_booking_request_v2';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.create_booking_request_v2(date, smallint, text, smallint, text, text, text, text, text[], text, text, integer, integer, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: service_role must execute create_booking_request_v2';
  END IF;
  IF has_table_privilege('anon', 'public.catalogue_publish_requests', 'SELECT')
     OR has_table_privilege('authenticated', 'public.catalogue_publish_requests', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL: anon/authenticated must NOT read catalogue_publish_requests directly';
  END IF;

  RAISE NOTICE 'PASS: All candidate RPC signatures, SECURITY DEFINER, search_path, and privilege checks verified';
END $$;

-- 2. Apply candidate 016 revocation inside this rolled-back transaction
DROP POLICY IF EXISTS services_admin_write ON public.services;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.services FROM anon, authenticated;

-- Ensure synthetic identities and fixture exist
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'cand.admin@beblush.local'),
  ('22222222-2222-2222-2222-222222222222', 'cand.user@beblush.local')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admins (user_id, email, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'cand.admin@beblush.local', 'owner')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.categories (id, short_label, title, sort_order, published)
VALUES ('skincare', 'Skincare', 'Skin & Facials', 10, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (
  id, category_id, category_label, subgroup_title, name, name_ta,
  price, price_display, is_onwards, booking_service_id, estimated_minutes,
  is_regular_essential, is_effective_pick, published, sort_order
) VALUES (
  'cand-svc-1', 'skincare', 'Skincare', 'Facials',
  'Candidate Test Facial', 'வேட்பாளர் ஃபேஷியல்',
  1000, U&'\20B91,000', FALSE, 'hydrafacial', 60, TRUE, FALSE, TRUE, 10
) ON CONFLICT (id) DO NOTHING;

GRANT SELECT ON public.services TO authenticated;

-- 3. Verify direct writes on public.services are DENIED under authenticated admin after 016
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

DO $$
DECLARE
  v_rev TEXT;
  v_res JSONB;
BEGIN
  BEGIN
    UPDATE public.services SET price = 999 WHERE id = 'cand-svc-1';
    RAISE EXCEPTION 'FAIL 016: Direct admin UPDATE should be denied' USING ERRCODE = 'P0004';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS 016a: Direct admin UPDATE on public.services denied';
  END;

  BEGIN
    INSERT INTO public.services (
      id, category_id, category_label, subgroup_title, name,
      price, price_display, is_onwards, booking_service_id, estimated_minutes,
      is_regular_essential, is_effective_pick, published, sort_order
    ) VALUES (
      'cand-direct-blocked', 'skincare', 'Skincare', 'Facials', 'Blocked Direct',
      500, U&'\20B9500', FALSE, 'hydrafacial', 30, FALSE, FALSE, FALSE, 99
    );
    RAISE EXCEPTION 'FAIL 016: Direct admin INSERT should be denied' USING ERRCODE = 'P0004';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS 016b: Direct admin INSERT on public.services denied';
  END;

  BEGIN
    DELETE FROM public.services WHERE id = 'cand-svc-1';
    RAISE EXCEPTION 'FAIL 016: Direct admin DELETE should be denied' USING ERRCODE = 'P0004';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS 016c: Direct admin DELETE on public.services denied';
  END;

  -- Authorized RPC publish MUST still succeed after 016 removes direct table writes
  SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    INTO v_rev FROM public.services WHERE id = 'cand-svc-1';

  v_res := public.admin_publish_catalogue_changes(
    'cand_pub_after_016',
    jsonb_build_array(jsonb_build_object(
      'kind', 'update',
      'id', 'cand-svc-1',
      'expected', jsonb_build_object(
        'id', 'cand-svc-1', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'Candidate Test Facial', 'name_ta', 'வேட்பாளர் ஃபேஷியல்',
        'price', 1000, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10, 'revision_token', v_rev
      ),
      'after', jsonb_build_object(
        'id', 'cand-svc-1', 'category_id', 'skincare', 'category_label', 'Skincare',
        'subgroup_title', 'Facials', 'name', 'Candidate Test Facial', 'name_ta', 'வேட்பாளர் ஃபேஷியல்',
        'price', 1350, 'is_onwards', false, 'booking_service_id', 'hydrafacial',
        'estimated_minutes', 60, 'is_regular_essential', true, 'is_effective_pick', false,
        'published', true, 'sort_order', 10
      )
    ))
  );

  IF (v_res->>'affected_count')::INT IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'FAIL 016d: RPC publish failed after direct-write revoke';
  END IF;
  IF (SELECT price_display FROM public.services WHERE id = 'cand-svc-1') IS DISTINCT FROM U&'\20B91,350' THEN
    RAISE EXCEPTION 'FAIL 016d: Expected INR price_display U&''\\20B91,350''';
  END IF;

  RAISE NOTICE 'PASS 016d: Authorized admin_publish_catalogue_changes succeeded after revoking direct writes';
END $$;

-- 4. Verify non-admin authenticated user cannot invoke publish or reschedule RPCs
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
DO $$
BEGIN
  BEGIN
    PERFORM public.admin_publish_catalogue_changes('cand_nonadmin_pub', '[]'::JSONB);
    RAISE EXCEPTION 'FAIL: non-admin publish should raise 42501' USING ERRCODE = 'P0004';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: non-admin admin_publish_catalogue_changes denied (42501)';
  END;

  BEGIN
    PERFORM public.admin_reschedule_booking('bk_nonexistent', (now() AT TIME ZONE 'Asia/Kolkata')::DATE + 2, 11::SMALLINT, 'salon');
    RAISE EXCEPTION 'FAIL: non-admin reschedule should raise 42501' USING ERRCODE = 'P0004';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    RAISE NOTICE 'PASS: non-admin admin_reschedule_booking denied (42501)';
  END;
END $$;

RESET ROLE;
ROLLBACK;
\echo 'Staging candidate verification PASSED (016 rolled back cleanly).'
