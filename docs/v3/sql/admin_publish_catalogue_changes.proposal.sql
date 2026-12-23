-- ============================================================================
-- BE BLUSH 3.0 — Studio OS (Phase 2B.3)
-- PROPOSAL ONLY — DO NOT PLACE IN supabase/migrations/ OR APPLY TO PRODUCTION
-- ============================================================================
-- Function: public.admin_publish_catalogue_changes
-- Purpose:  Atomically publish explicit changed service records (create,
--           update, unpublish) with deterministic row locking, optimistic
--           compare-and-swap verification, strict schema validation, and zero
--           destructive deletes.
--
-- Security Model Justification (SECURITY DEFINER):
--   Preferred model is SECURITY INVOKER when table grants/RLS alone suffice.
--   However, to make this RPC the SOLE administrative write authority (by
--   removing direct authenticated INSERT/UPDATE/DELETE policies on
--   public.services in an approved companion migration below), SECURITY DEFINER
--   is required so authenticated admins can mutate public.services strictly
--   through this audited transaction while direct table writes are denied.
--
-- Hardening:
--   - SET search_path = public, pg_temp
--   - Schema-qualified table and helper references throughout
--   - Explicit caller authentication (auth.uid() IS NOT NULL)
--   - Explicit trusted authorization (public.is_studio_admin())
--   - REVOKE ALL FROM PUBLIC, anon
--   - GRANT EXECUTE TO authenticated (never anon)
--   - Optional future hardening (commented below): revoke direct write RLS on
--     public.services so no browser client can bypass this RPC.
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
  v_updated public.services%ROWTYPE;
  v_updated_rows JSONB := '[]'::JSONB;

  -- Validated target fields (matching public.services exact schema)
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
  v_expected_updated_at TEXT;
  v_expected_price NUMERIC;
  v_expected_minutes NUMERIC;
  v_expected_published BOOLEAN;
  v_expected_name TEXT;
  v_expected_name_ta TEXT;
  v_expected_category_id TEXT;
  v_expected_category_label TEXT;
  v_expected_subgroup_title TEXT;
  v_expected_is_onwards BOOLEAN;
  v_expected_qualifier TEXT;
  v_expected_waxing_variant TEXT;
  v_expected_booking_service_id TEXT;
  v_expected_is_regular BOOLEAN;
  v_expected_is_effective BOOLEAN;
  v_expected_benefit_hint TEXT;
  v_expected_benefit_hint_ta TEXT;
  v_expected_sort_order NUMERIC;
  v_max_catalog_services CONSTANT INTEGER := 350;
  v_current_total INTEGER;
  v_creates_count INTEGER := 0;
BEGIN
  -- 1. Authentication & trusted administrator authorization
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;

  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  -- 2. Request-level validation
  IF v_req_id = '' OR length(v_req_id) > 128 OR v_req_id !~ '^[a-zA-Z0-9_-]+$' THEN
    RAISE EXCEPTION 'Invalid publish request identifier.' USING ERRCODE = '22023';
  END IF;

  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'array' THEN
    RAISE EXCEPTION 'Changes payload must be a JSON array.' USING ERRCODE = '22023';
  END IF;

  v_change_count := jsonb_array_length(p_changes);
  IF v_change_count = 0 THEN
    RAISE EXCEPTION 'At least one change is required to publish.' USING ERRCODE = '22023';
  END IF;

  IF v_change_count > v_max_catalog_services THEN
    RAISE EXCEPTION 'Too many catalogue changes in one transaction.' USING ERRCODE = '22023';
  END IF;

  -- 3. Pre-pass: validate structure, detect duplicate IDs, collect existing IDs
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_changes) LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Each change entry must be a JSON object.' USING ERRCODE = '22023';
    END IF;

    v_kind := btrim(coalesce(v_item->>'kind', ''));
    IF v_kind NOT IN ('create', 'update', 'unpublish') THEN
      RAISE EXCEPTION 'Unsupported change kind: %. Deletion is prohibited.', v_kind USING ERRCODE = '22023';
    END IF;

    v_id := btrim(coalesce(v_item->>'id', ''));
    IF length(v_id) < 2 OR length(v_id) > 64 OR v_id !~ '^[a-zA-Z0-9_-]+$' THEN
      RAISE EXCEPTION 'Invalid service ID format.' USING ERRCODE = '22023';
    END IF;

    IF v_id = ANY(v_seen_ids) THEN
      RAISE EXCEPTION 'Duplicate service ID in publish request: %', v_id USING ERRCODE = '22023';
    END IF;
    v_seen_ids := array_append(v_seen_ids, v_id);

    IF v_kind = 'create' THEN
      v_creates_count := v_creates_count + 1;
    ELSE
      v_existing_ids := array_append(v_existing_ids, v_id);
      IF jsonb_typeof(v_item->'expected') <> 'object' THEN
        RAISE EXCEPTION 'Expected original snapshot is required for service %.', v_id USING ERRCODE = '22023';
      END IF;
    END IF;

    IF jsonb_typeof(v_item->'after') <> 'object' THEN
      RAISE EXCEPTION 'Target service record is required for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF coalesce(v_item->'after'->>'id', '') <> v_id THEN
      RAISE EXCEPTION 'Service ID mismatch in payload for %.', v_id USING ERRCODE = '22023';
    END IF;
  END LOOP;

  -- 4. Lock all affected existing rows in deterministic ascending ID order
  --    (prevents deadlocks between concurrent admin publish transactions)
  IF array_length(v_existing_ids, 1) > 0 THEN
    PERFORM s.id
    FROM public.services AS s
    WHERE s.id = ANY(v_existing_ids)
    ORDER BY s.id ASC
    FOR UPDATE;
  END IF;

  -- 5. Enforce catalogue max size bound on creates
  IF v_creates_count > 0 THEN
    SELECT count(*)::INTEGER INTO v_current_total FROM public.services;
    IF v_current_total + v_creates_count > v_max_catalog_services THEN
      RAISE EXCEPTION 'Catalogue limit (%) would be exceeded.', v_max_catalog_services USING ERRCODE = '22023';
    END IF;
  END IF;

  -- 6. Validate every entry against schema constraints & expected locked state,
  --    then apply mutations inside this single transaction.
  FOR v_item IN
    SELECT elem.value
    FROM jsonb_array_elements(p_changes) AS elem(value)
    ORDER BY btrim(coalesce(elem.value->>'id', '')) ASC
  LOOP
    v_kind := btrim(v_item->>'kind');
    v_id := btrim(v_item->>'id');
    v_after := v_item->'after';
    v_expected := v_item->'expected';

    -- Extract & strictly validate fields (NO silent clamping or coercion)
    v_category_id := btrim(coalesce(v_after->>'category_id', ''));
    IF NOT EXISTS (SELECT 1 FROM public.categories AS c WHERE c.id = v_category_id) THEN
      RAISE EXCEPTION 'Invalid category reference for service %: %', v_id, v_category_id USING ERRCODE = '22023';
    END IF;

    v_category_label := btrim(coalesce(v_after->>'category_label', ''));
    IF length(v_category_label) < 1 OR length(v_category_label) > 40 THEN
      RAISE EXCEPTION 'Invalid category_label for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_subgroup_title := btrim(coalesce(v_after->>'subgroup_title', ''));
    IF length(v_subgroup_title) < 1 OR length(v_subgroup_title) > 60 THEN
      RAISE EXCEPTION 'Invalid subgroup_title for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_name := btrim(coalesce(v_after->>'name', ''));
    IF length(v_name) < 2 OR length(v_name) > 80 THEN
      RAISE EXCEPTION 'Invalid English name length for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_name_ta := nullif(btrim(coalesce(v_after->>'name_ta', '')), '');
    IF v_name_ta IS NOT NULL AND length(v_name_ta) > 100 THEN
      RAISE EXCEPTION 'Tamil name exceeds 100 characters for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_after->'price') <> 'number' THEN
      RAISE EXCEPTION 'Price must be a numeric integer for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_price_num := (v_after->>'price')::NUMERIC;
    IF v_price_num <> trunc(v_price_num) OR v_price_num < 0 OR v_price_num > 500000 THEN
      RAISE EXCEPTION 'Price must be a whole INR integer between 0 and 500000 for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_price := v_price_num::INTEGER;

    IF jsonb_typeof(v_after->'is_onwards') <> 'boolean' THEN
      RAISE EXCEPTION 'is_onwards must be a boolean for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_is_onwards := (v_after->>'is_onwards')::BOOLEAN;

    v_price_display := '₹' || trim(to_char(v_price, 'FM999,999,990')) || CASE WHEN v_is_onwards THEN ' onwards' ELSE '' END;

    v_qualifier := nullif(btrim(coalesce(v_after->>'qualifier', '')), '');
    IF v_qualifier IS NOT NULL AND length(v_qualifier) > 40 THEN
      RAISE EXCEPTION 'Qualifier exceeds 40 characters for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_waxing_variant := nullif(btrim(coalesce(v_after->>'waxing_variant', '')), '');
    IF v_waxing_variant IS NOT NULL AND v_waxing_variant NOT IN ('hot', 'flavour', 'rollon') THEN
      RAISE EXCEPTION 'Invalid waxing_variant for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_booking_service_id := btrim(coalesce(v_after->>'booking_service_id', ''));
    IF length(v_booking_service_id) < 1 OR length(v_booking_service_id) > 40 THEN
      RAISE EXCEPTION 'Invalid booking_service_id for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_after->'estimated_minutes') <> 'number' THEN
      RAISE EXCEPTION 'estimated_minutes must be a numeric integer for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_est_min_num := (v_after->>'estimated_minutes')::NUMERIC;
    IF v_est_min_num <> trunc(v_est_min_num) OR v_est_min_num < 5 OR v_est_min_num > 480 THEN
      RAISE EXCEPTION 'Duration must be a whole integer between 5 and 480 minutes for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_estimated_minutes := v_est_min_num::INTEGER;

    IF jsonb_typeof(v_after->'is_regular_essential') <> 'boolean'
       OR jsonb_typeof(v_after->'is_effective_pick') <> 'boolean'
       OR jsonb_typeof(v_after->'published') <> 'boolean' THEN
      RAISE EXCEPTION 'Boolean flags are invalid for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_is_regular_essential := (v_after->>'is_regular_essential')::BOOLEAN;
    v_is_effective_pick := (v_after->>'is_effective_pick')::BOOLEAN;
    v_published := (v_after->>'published')::BOOLEAN;

    IF v_kind = 'unpublish' AND v_published IS TRUE THEN
      RAISE EXCEPTION 'Unpublish change must set published = false for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_benefit_hint := nullif(btrim(coalesce(v_after->>'benefit_hint', '')), '');
    IF v_benefit_hint IS NOT NULL AND length(v_benefit_hint) > 140 THEN
      RAISE EXCEPTION 'benefit_hint exceeds 140 characters for service %.', v_id USING ERRCODE = '22023';
    END IF;

    v_benefit_hint_ta := nullif(btrim(coalesce(v_after->>'benefit_hint_ta', '')), '');
    IF v_benefit_hint_ta IS NOT NULL AND length(v_benefit_hint_ta) > 160 THEN
      RAISE EXCEPTION 'benefit_hint_ta exceeds 160 characters for service %.', v_id USING ERRCODE = '22023';
    END IF;

    IF jsonb_typeof(v_after->'sort_order') <> 'number' THEN
      RAISE EXCEPTION 'sort_order must be a numeric integer for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_sort_num := (v_after->>'sort_order')::NUMERIC;
    IF v_sort_num <> trunc(v_sort_num) OR v_sort_num < 0 OR v_sort_num > 10000 THEN
      RAISE EXCEPTION 'sort_order must be a whole integer between 0 and 10000 for service %.', v_id USING ERRCODE = '22023';
    END IF;
    v_sort_order := v_sort_num::INTEGER;

    IF v_kind = 'create' THEN
      -- Protected by PRIMARY KEY (id) uniqueness constraint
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
      -- Re-read already-locked row
      SELECT * INTO v_locked
      FROM public.services AS s
      WHERE s.id = v_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'CONFLICT: Service no longer exists on server: %', v_id USING ERRCODE = '40001';
      END IF;

      -- Optimistic compare-and-swap against expected original values
      v_expected_updated_at := nullif(btrim(coalesce(v_expected->>'updated_at', '')), '');
      IF v_expected_updated_at IS NOT NULL THEN
        IF v_locked.updated_at <> v_expected_updated_at::TIMESTAMPTZ THEN
          RAISE EXCEPTION 'CONFLICT: Concurrent modification detected for service % (revision mismatch).', v_id USING ERRCODE = '40001';
        END IF;
      END IF;

      v_expected_name := v_expected->>'name';
      v_expected_name_ta := nullif(v_expected->>'name_ta', '');
      v_expected_category_id := v_expected->>'category_id';
      v_expected_category_label := v_expected->>'category_label';
      v_expected_subgroup_title := v_expected->>'subgroup_title';
      v_expected_price := (v_expected->>'price')::NUMERIC;
      v_expected_is_onwards := (v_expected->>'is_onwards')::BOOLEAN;
      v_expected_qualifier := nullif(v_expected->>'qualifier', '');
      v_expected_waxing_variant := nullif(v_expected->>'waxing_variant', '');
      v_expected_booking_service_id := v_expected->>'booking_service_id';
      v_expected_minutes := (v_expected->>'estimated_minutes')::NUMERIC;
      v_expected_is_regular := (v_expected->>'is_regular_essential')::BOOLEAN;
      v_expected_is_effective := (v_expected->>'is_effective_pick')::BOOLEAN;
      v_expected_benefit_hint := nullif(v_expected->>'benefit_hint', '');
      v_expected_benefit_hint_ta := nullif(v_expected->>'benefit_hint_ta', '');
      v_expected_published := (v_expected->>'published')::BOOLEAN;
      v_expected_sort_order := (v_expected->>'sort_order')::NUMERIC;

      IF v_locked.name IS DISTINCT FROM v_expected_name
         OR v_locked.name_ta IS DISTINCT FROM v_expected_name_ta
         OR v_locked.category_id IS DISTINCT FROM v_expected_category_id
         OR v_locked.category_label IS DISTINCT FROM v_expected_category_label
         OR v_locked.subgroup_title IS DISTINCT FROM v_expected_subgroup_title
         OR v_locked.price IS DISTINCT FROM v_expected_price::INTEGER
         OR v_locked.is_onwards IS DISTINCT FROM v_expected_is_onwards
         OR v_locked.qualifier IS DISTINCT FROM v_expected_qualifier
         OR v_locked.waxing_variant IS DISTINCT FROM v_expected_waxing_variant
         OR v_locked.booking_service_id IS DISTINCT FROM v_expected_booking_service_id
         OR v_locked.estimated_minutes IS DISTINCT FROM v_expected_minutes::INTEGER
         OR v_locked.is_regular_essential IS DISTINCT FROM v_expected_is_regular
         OR v_locked.is_effective_pick IS DISTINCT FROM v_expected_is_effective
         OR v_locked.benefit_hint IS DISTINCT FROM v_expected_benefit_hint
         OR v_locked.benefit_hint_ta IS DISTINCT FROM v_expected_benefit_hint_ta
         OR v_locked.published IS DISTINCT FROM v_expected_published
         OR v_locked.sort_order IS DISTINCT FROM v_expected_sort_order::INTEGER THEN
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
    v_updated_rows := v_updated_rows || jsonb_build_array(to_jsonb(v_updated));
  END LOOP;

  RETURN jsonb_build_object(
    'request_id', v_req_id,
    'affected_ids', to_jsonb(v_affected_ids),
    'affected_count', coalesce(array_length(v_affected_ids, 1), 0),
    'services', v_updated_rows
  );
END;
$$;

-- Restrict RPC execution strictly to authenticated users (internal check requires admin role)
REVOKE ALL ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB) TO authenticated;

-- ============================================================================
-- COMPANION HARDENING (REQUIRED FOR "SOLE WRITE AUTHORITY" CLAIM):
-- Currently migration 002 grants:
--   CREATE POLICY services_admin_write ON public.services
--     FOR ALL TO authenticated
--     USING (public.is_studio_admin()) WITH CHECK (public.is_studio_admin());
--
-- Until that policy is removed/narrowed in an approved migration, an
-- authenticated admin client could still issue direct REST writes bypassing
-- admin_publish_catalogue_changes.
--
-- Uncomment ONLY when approved alongside production deployment:
--   DROP POLICY IF EXISTS services_admin_write ON public.services;
--   REVOKE INSERT, UPDATE, DELETE ON TABLE public.services FROM anon, authenticated;
-- ============================================================================
