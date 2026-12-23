-- ============================================================================
-- BE BLUSH 3.0 — Studio OS (Phase 2B.4 Hardened Proposal)
-- PROPOSAL ONLY — DO NOT PLACE IN supabase/migrations/ OR APPLY TO PRODUCTION
-- ============================================================================
-- Companion table for durable publish-request idempotency / recovery:
--   CREATE TABLE IF NOT EXISTS public.catalogue_publish_requests (
--     request_id TEXT PRIMARY KEY,
--     request_hash TEXT NOT NULL,
--     actor_user_id UUID NOT NULL,
--     response_json JSONB NOT NULL,
--     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
--     expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours')
--   );
--   ALTER TABLE public.catalogue_publish_requests ENABLE ROW LEVEL SECURITY;
--   (No public/authenticated direct table policies; accessed strictly via this
--    SECURITY DEFINER RPC.)
--
-- Key Phase 2B.4 hardening fixes:
--   1. Strict JSON key-existence & NULL-safe type validation (no missing keys,
--      prohibited nulls, wrong types, or non-integer numbers).
--   2. Concurrency-safe 350-record capacity guard via transaction advisory lock
--      `pg_advisory_xact_lock(hashtext('beblush:services:capacity'))`.
--   3. Exact microsecond-precision opaque revision token (UTC ISO with .US) —
--      never rounded to JavaScript millisecond precision.
--   4. Durable publish-request idempotency so retries after a lost response
--      return the original committed result instead of double-applying.
--   5. Deterministic lock ordering:
--        (a) idempotency advisory lock (`catpub:<request_id>`)
--        (b) capacity advisory lock (`beblush:services:capacity`) when creates > 0
--        (c) `public.services` rows in ascending `id` order (`FOR UPDATE`)
--   6. Explicit auth + `public.is_studio_admin()`, `SET search_path = public, pg_temp`,
--      `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`
--   7. Zero destructive deletes (prohibited by design).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_publish_catalogue_changes(
  p_request_id TEXT,
  p_changes JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req_id TEXT := btrim(coalesce(p_request_id, ''));
  v_req_hash TEXT;
  v_idem public.catalogue_publish_requests%ROWTYPE;
  v_change_count INTEGER;
  v_seen_ids TEXT[] := '{}';
  v_existing_ids TEXT[] := '{}';
  v_affected_ids TEXT[] := '{}';
  v_item JSONB;
  v_kind TEXT;
  v_id TEXT;
  v_after JSONB;
  v_expected JSONB;
  v_locked public.services%ROWTYPE;
  v_locked_rev TEXT;
  v_updated public.services%ROWTYPE;
  v_updated_rows JSONB := '[]'::JSONB;
  v_result JSONB;

  v_category_id TEXT;
  v_category_label TEXT;
  v_subgroup_title TEXT;
  v_name TEXT;
  v_name_ta TEXT;
  v_price_num NUMERIC;
  v_price INTEGER;
  v_is_onwards BOOLEAN;
  v_price_display TEXT;
  v_qualifier TEXT;
  v_waxing_variant TEXT;
  v_booking_service_id TEXT;
  v_est_min_num NUMERIC;
  v_estimated_minutes INTEGER;
  v_is_regular_essential BOOLEAN;
  v_is_effective_pick BOOLEAN;
  v_benefit_hint TEXT;
  v_benefit_hint_ta TEXT;
  v_published BOOLEAN;
  v_sort_num NUMERIC;
  v_sort_order INTEGER;

  v_expected_rev TEXT;
  v_max_catalog_services CONSTANT INTEGER := 350;
  v_current_total INTEGER;
  v_creates_count INTEGER := 0;
  v_required_keys CONSTANT TEXT[] := ARRAY[
    'id', 'category_id', 'category_label', 'subgroup_title', 'name',
    'price', 'is_onwards', 'booking_service_id', 'estimated_minutes',
    'is_regular_essential', 'is_effective_pick', 'published', 'sort_order'
  ];
  v_rk TEXT;
BEGIN
  -- 1. Authentication & trusted administrator authorization
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  -- 2. Request-level validation & durable idempotency check
  IF v_req_id = '' OR length(v_req_id) > 128 OR v_req_id !~ '^[a-zA-Z0-9_-]+$' THEN
    RAISE EXCEPTION 'Invalid publish request identifier.' USING ERRCODE = '22023';
  END IF;

  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'array' THEN
    RAISE EXCEPTION 'Changes payload must be a JSON array.' USING ERRCODE = '22023';
  END IF;

  v_req_hash := encode(extensions.digest(convert_to(p_changes::TEXT, 'UTF8'), 'sha256'), 'hex');

  PERFORM pg_advisory_xact_lock(hashtext('catpub:' || v_req_id));
  DELETE FROM public.catalogue_publish_requests WHERE expires_at <= now();

  SELECT * INTO v_idem
  FROM public.catalogue_publish_requests
  WHERE request_id = v_req_id;

  IF FOUND THEN
    IF v_idem.request_hash IS DISTINCT FROM v_req_hash THEN
      RAISE EXCEPTION 'CONFLICT: Publish request ID reused with different payload.' USING ERRCODE = '40001';
    END IF;
    IF v_idem.actor_user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
    END IF;
    RETURN v_idem.response_json;
  END IF;

  v_change_count := jsonb_array_length(p_changes);
  IF v_change_count = 0 THEN
    RAISE EXCEPTION 'At least one change is required to publish.' USING ERRCODE = '22023';
  END IF;

  IF v_change_count > v_max_catalog_services THEN
    RAISE EXCEPTION 'Too many catalogue changes in one transaction.' USING ERRCODE = '22023';
  END IF;

  -- 3. Pre-pass: strict key existence, NULL-safe types, duplicate ID check
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_changes) LOOP
    IF v_item IS NULL OR jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Each change entry must be a JSON object.' USING ERRCODE = '22023';
    END IF;

    IF NOT (v_item ? 'kind' AND v_item ? 'id' AND v_item ? 'after') THEN
      RAISE EXCEPTION 'Change entry is missing required fields (kind, id, after).' USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_item->'kind') <> 'string' OR jsonb_typeof(v_item->'id') <> 'string' THEN
      RAISE EXCEPTION 'Change kind and id must be strings.' USING ERRCODE = '22023';
    END IF;

    v_kind := btrim(v_item->>'kind');
    IF v_kind NOT IN ('create', 'update', 'unpublish') THEN
      RAISE EXCEPTION 'Unsupported change kind: %. Deletion is prohibited.', v_kind USING ERRCODE = '22023';
    END IF;

    v_id := btrim(v_item->>'id');
    IF length(v_id) < 2 OR length(v_id) > 64 OR v_id !~ '^[a-zA-Z0-9_-]+$' THEN
      RAISE EXCEPTION 'Invalid service ID format.' USING ERRCODE = '22023';
    END IF;

    IF v_id = ANY(v_seen_ids) THEN
      RAISE EXCEPTION 'Duplicate service ID in publish request: %', v_id USING ERRCODE = '22023';
    END IF;
    v_seen_ids := array_append(v_seen_ids, v_id);

    IF jsonb_typeof(v_item->'after') <> 'object' THEN
      RAISE EXCEPTION 'Target service record must be a JSON object for %.', v_id USING ERRCODE = '22023';
    END IF;

    FOREACH v_rk IN ARRAY v_required_keys LOOP
      IF NOT ((v_item->'after') ? v_rk) OR jsonb_typeof((v_item->'after')->v_rk) = 'null' THEN
        RAISE EXCEPTION 'Missing or null required field "%" for service %.', v_rk, v_id USING ERRCODE = '22023';
      END IF;
    END LOOP;

    IF v_kind = 'create' THEN
      v_creates_count := v_creates_count + 1;
    ELSE
      v_existing_ids := array_append(v_existing_ids, v_id);
      IF NOT (v_item ? 'expected') OR jsonb_typeof(v_item->'expected') <> 'object' THEN
        RAISE EXCEPTION 'Expected original snapshot is required for service %.', v_id USING ERRCODE = '22023';
      END IF;
      FOREACH v_rk IN ARRAY v_required_keys LOOP
        IF NOT ((v_item->'expected') ? v_rk) OR jsonb_typeof((v_item->'expected')->v_rk) = 'null' THEN
          RAISE EXCEPTION 'Missing or null expected field "%" for service %.', v_rk, v_id USING ERRCODE = '22023';
        END IF;
      END LOOP;
    END IF;

    IF coalesce(v_item->'after'->>'id', '') <> v_id THEN
      RAISE EXCEPTION 'Service ID mismatch in payload for %.', v_id USING ERRCODE = '22023';
    END IF;
  END LOOP;

  -- 4. Concurrency-safe capacity lock BEFORE counting creates
  IF v_creates_count > 0 THEN
    PERFORM pg_advisory_xact_lock(hashtext('beblush:services:capacity'));
    SELECT count(*)::INTEGER INTO v_current_total FROM public.services;
    IF v_current_total + v_creates_count > v_max_catalog_services THEN
      RAISE EXCEPTION 'Catalogue limit (%) would be exceeded.', v_max_catalog_services USING ERRCODE = '22023';
    END IF;
  END IF;

  -- 5. Deterministic row locks in ascending ID order
  IF array_length(v_existing_ids, 1) > 0 THEN
    PERFORM s.id
    FROM public.services AS s
    WHERE s.id = ANY(v_existing_ids)
    ORDER BY s.id ASC
    FOR UPDATE;
  END IF;

  -- 6. Validate and mutate inside this single transaction
  FOR v_item IN
    SELECT elem.value
    FROM jsonb_array_elements(p_changes) AS elem(value)
    ORDER BY btrim(elem.value->>'id') ASC
  LOOP
    v_kind := btrim(v_item->>'kind');
    v_id := btrim(v_item->>'id');
    v_after := v_item->'after';
    v_expected := v_item->'expected';

    -- Strict field type & bound checks (NO silent clamping)
    v_category_id := btrim(v_after->>'category_id');
    IF NOT EXISTS (SELECT 1 FROM public.categories AS c WHERE c.id = v_category_id) THEN
      RAISE EXCEPTION 'Invalid category reference for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_category_label := btrim(v_after->>'category_label');
    v_subgroup_title := btrim(v_after->>'subgroup_title');
    v_name := btrim(v_after->>'name');
    v_name_ta := nullif(btrim(coalesce(v_after->>'name_ta', '')), '');
    v_qualifier := nullif(btrim(coalesce(v_after->>'qualifier', '')), '');
    v_waxing_variant := nullif(btrim(coalesce(v_after->>'waxing_variant', '')), '');
    v_booking_service_id := btrim(v_after->>'booking_service_id');
    v_benefit_hint := nullif(btrim(coalesce(v_after->>'benefit_hint', '')), '');
    v_benefit_hint_ta := nullif(btrim(coalesce(v_after->>'benefit_hint_ta', '')), '');

    IF length(v_category_label) NOT BETWEEN 1 AND 40
       OR length(v_subgroup_title) NOT BETWEEN 1 AND 60
       OR length(v_name) NOT BETWEEN 2 AND 80
       OR (v_name_ta IS NOT NULL AND length(v_name_ta) > 100)
       OR (v_qualifier IS NOT NULL AND length(v_qualifier) > 40)
       OR (v_waxing_variant IS NOT NULL AND v_waxing_variant NOT IN ('hot', 'flavour', 'rollon'))
       OR length(v_booking_service_id) NOT BETWEEN 1 AND 40
       OR (v_benefit_hint IS NOT NULL AND length(v_benefit_hint) > 140)
       OR (v_benefit_hint_ta IS NOT NULL AND length(v_benefit_hint_ta) > 160) THEN
      RAISE EXCEPTION 'Text field constraint violated for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_after->'price') <> 'number'
       OR jsonb_typeof(v_after->'estimated_minutes') <> 'number'
       OR jsonb_typeof(v_after->'sort_order') <> 'number'
       OR jsonb_typeof(v_after->'is_onwards') <> 'boolean'
       OR jsonb_typeof(v_after->'is_regular_essential') <> 'boolean'
       OR jsonb_typeof(v_after->'is_effective_pick') <> 'boolean'
       OR jsonb_typeof(v_after->'published') <> 'boolean' THEN
      RAISE EXCEPTION 'Invalid field types for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_price_num := (v_after->>'price')::NUMERIC;
    v_est_min_num := (v_after->>'estimated_minutes')::NUMERIC;
    v_sort_num := (v_after->>'sort_order')::NUMERIC;

    IF v_price_num <> trunc(v_price_num) OR v_price_num < 0 OR v_price_num > 500000
       OR v_est_min_num <> trunc(v_est_min_num) OR v_est_min_num < 5 OR v_est_min_num > 480
       OR v_sort_num <> trunc(v_sort_num) OR v_sort_num < 0 OR v_sort_num > 10000 THEN
      RAISE EXCEPTION 'Numeric bounds violated for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_price := v_price_num::INTEGER;
    v_estimated_minutes := v_est_min_num::INTEGER;
    v_sort_order := v_sort_num::INTEGER;
    v_is_onwards := (v_after->>'is_onwards')::BOOLEAN;
    v_is_regular_essential := (v_after->>'is_regular_essential')::BOOLEAN;
    v_is_effective_pick := (v_after->>'is_effective_pick')::BOOLEAN;
    v_published := (v_after->>'published')::BOOLEAN;
    v_price_display := '₹' || trim(to_char(v_price, 'FM999,999,990')) || CASE WHEN v_is_onwards THEN ' onwards' ELSE '' END;

    IF v_kind = 'unpublish' AND v_published IS TRUE THEN
      RAISE EXCEPTION 'Unpublish change must set published = false for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF v_kind = 'create' THEN
      BEGIN
        INSERT INTO public.services (
          id, category_id, category_label, subgroup_title,
          name, name_ta, price, price_display, is_onwards,
          qualifier, waxing_variant, booking_service_id,
          estimated_minutes, is_regular_essential, is_effective_pick,
          benefit_hint, benefit_hint_ta, published, sort_order
        ) VALUES (
          v_id, v_category_id, v_category_label, v_subgroup_title,
          v_name, v_name_ta, v_price, v_price_display, v_is_onwards,
          v_qualifier, v_waxing_variant, v_booking_service_id,
          v_estimated_minutes, v_is_regular_essential, v_is_effective_pick,
          v_benefit_hint, v_benefit_hint_ta, v_published, v_sort_order
        )
        RETURNING * INTO v_updated;
      EXCEPTION
        WHEN unique_violation THEN
          RAISE EXCEPTION 'CONFLICT: Service ID already exists: %', v_id USING ERRCODE = '40001';
      END;
    ELSE
      SELECT * INTO v_locked FROM public.services AS s WHERE s.id = v_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'CONFLICT: Service no longer exists on server: %', v_id USING ERRCODE = '40001';
      END IF;

      -- Exact microsecond-precision opaque revision token comparison
      v_locked_rev := to_char(v_locked.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
      v_expected_rev := nullif(btrim(coalesce(v_expected->>'revision_token', '')), '');
      IF v_expected_rev IS NOT NULL AND v_locked_rev IS DISTINCT FROM v_expected_rev THEN
        RAISE EXCEPTION 'CONFLICT: Revision mismatch for service %.', v_id USING ERRCODE = '40001';
      END IF;

      -- Raw database column compare-and-swap
      IF v_locked.name IS DISTINCT FROM (v_expected->>'name')
         OR v_locked.name_ta IS DISTINCT FROM nullif(v_expected->>'name_ta', '')
         OR v_locked.category_id IS DISTINCT FROM (v_expected->>'category_id')
         OR v_locked.category_label IS DISTINCT FROM (v_expected->>'category_label')
         OR v_locked.subgroup_title IS DISTINCT FROM (v_expected->>'subgroup_title')
         OR v_locked.price IS DISTINCT FROM ((v_expected->>'price')::NUMERIC)::INTEGER
         OR v_locked.is_onwards IS DISTINCT FROM (v_expected->>'is_onwards')::BOOLEAN
         OR v_locked.qualifier IS DISTINCT FROM nullif(v_expected->>'qualifier', '')
         OR v_locked.waxing_variant IS DISTINCT FROM nullif(v_expected->>'waxing_variant', '')
         OR v_locked.booking_service_id IS DISTINCT FROM (v_expected->>'booking_service_id')
         OR v_locked.estimated_minutes IS DISTINCT FROM ((v_expected->>'estimated_minutes')::NUMERIC)::INTEGER
         OR v_locked.is_regular_essential IS DISTINCT FROM (v_expected->>'is_regular_essential')::BOOLEAN
         OR v_locked.is_effective_pick IS DISTINCT FROM (v_expected->>'is_effective_pick')::BOOLEAN
         OR v_locked.benefit_hint IS DISTINCT FROM nullif(v_expected->>'benefit_hint', '')
         OR v_locked.benefit_hint_ta IS DISTINCT FROM nullif(v_expected->>'benefit_hint_ta', '')
         OR v_locked.published IS DISTINCT FROM (v_expected->>'published')::BOOLEAN
         OR v_locked.sort_order IS DISTINCT FROM ((v_expected->>'sort_order')::NUMERIC)::INTEGER THEN
        RAISE EXCEPTION 'CONFLICT: Concurrent modification detected for service %.', v_id USING ERRCODE = '40001';
      END IF;

      UPDATE public.services AS s
      SET
        category_id = v_category_id,
        category_label = v_category_label,
        subgroup_title = v_subgroup_title,
        name = v_name,
        name_ta = v_name_ta,
        price = v_price,
        price_display = v_price_display,
        is_onwards = v_is_onwards,
        qualifier = v_qualifier,
        waxing_variant = v_waxing_variant,
        booking_service_id = v_booking_service_id,
        estimated_minutes = v_estimated_minutes,
        is_regular_essential = v_is_regular_essential,
        is_effective_pick = v_is_effective_pick,
        benefit_hint = v_benefit_hint,
        benefit_hint_ta = v_benefit_hint_ta,
        published = v_published,
        sort_order = v_sort_order
      WHERE s.id = v_id
      RETURNING * INTO v_updated;
    END IF;

    v_affected_ids := array_append(v_affected_ids, v_updated.id);
    v_updated_rows := v_updated_rows || jsonb_build_array(
      to_jsonb(v_updated) || jsonb_build_object(
        'revision_token',
        to_char(v_updated.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
      )
    );
  END LOOP;

  v_result := jsonb_build_object(
    'request_id', v_req_id,
    'affected_ids', to_jsonb(v_affected_ids),
    'affected_count', coalesce(array_length(v_affected_ids, 1), 0),
    'services', v_updated_rows
  );

  INSERT INTO public.catalogue_publish_requests (request_id, request_hash, actor_user_id, response_json)
  VALUES (v_req_id, v_req_hash, auth.uid(), v_result);

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) TO authenticated;
