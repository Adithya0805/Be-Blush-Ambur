-- ============================================================================
-- DEVELOPMENT CANDIDATE ONLY — DO NOT PLACE IN supabase/migrations/ UNTIL APPROVED
-- DR-03.1 Hardened Candidate: 017_unified_customer_visits.candidate.sql
-- Target: PostgreSQL 17 (Supabase hosted)
--
-- Additive architecture unifying:
--   - public.customers (reused, non-destructive trigger fix — zero duplicates)
--   - public.bookings / public.booking_slots (sole scheduling source of truth)
--   - public.visits (lifecycle, source, integer-paise totals, payment state)
--   - public.visit_items (immutable service price/name/duration snapshots)
--   - public.visit_requests (durable idempotency, full canonical hash, actor check)
--
-- Prerequisites: Migrations 001–012 (and recommended Candidates 013–015).
-- Compatibility: Zero direct DML on public.services (Candidate 016 safe).
-- ============================================================================

-- 1. Fix Migration 005 silent customer-name overwrite trigger (non-destructive)
CREATE OR REPLACE FUNCTION public.sync_booking_customer_link()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_phone TEXT;
BEGIN
  v_phone := public.normalize_indian_phone(NEW.customer_phone);
  IF v_phone IS NOT NULL THEN
    INSERT INTO public.customers (phone, name, preferred_chair)
    VALUES (v_phone, left(btrim(coalesce(NEW.customer_name, 'Guest')), 80), NEW.chair)
    ON CONFLICT (phone) DO NOTHING;
    NEW.customer_id := v_phone;
  END IF;
  RETURN NEW;
END;
$$;

-- 2. Backward-compatible expansion of bookings.source to support phone & whatsapp
DO $$
DECLARE
  c_name TEXT;
BEGIN
  SELECT con.conname INTO c_name
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'bookings'
    AND con.contype = 'c'
    AND pg_get_constraintdef(con.oid) LIKE '%source%'
    AND pg_get_constraintdef(con.oid) LIKE '%walkin%';

  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.bookings DROP CONSTRAINT %I', c_name);
  END IF;

  ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_source_check
    CHECK (source IN ('online', 'walkin', 'phone', 'whatsapp', 'waitlist'));
END $$;

-- 3. public.visits — separates visit execution & integer-paise financials from scheduling
CREATE TABLE IF NOT EXISTS public.visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone TEXT NOT NULL REFERENCES public.customers(phone) ON UPDATE CASCADE ON DELETE RESTRICT,
  booking_id TEXT UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  source TEXT NOT NULL CHECK (source IN ('walkin', 'phone', 'whatsapp', 'online')),
  timing TEXT NOT NULL CHECK (timing IN ('now', 'scheduled')),
  lifecycle_status TEXT NOT NULL DEFAULT 'registered'
    CHECK (lifecycle_status IN ('registered', 'in_service', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'paid', 'voided')),
  payment_method TEXT
    CHECK (payment_method IS NULL OR payment_method IN ('cash', 'upi', 'card', 'complimentary')),
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  final_amount_paise BIGINT NOT NULL CHECK (final_amount_paise >= 0),
  paid_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (paid_amount_paise >= 0),
  total_duration_minutes INTEGER NOT NULL CHECK (total_duration_minutes > 0 AND total_duration_minutes <= 720),
  resource_chair TEXT CHECK (resource_chair IS NULL OR resource_chair IN ('salon', 'bridal')),
  notes TEXT NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
  registered_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  service_started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  paid_confirmed_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_visits_discount_le_subtotal CHECK (discount_paise <= subtotal_paise),
  CONSTRAINT chk_visits_final_exact CHECK (final_amount_paise = subtotal_paise - discount_paise),
  CONSTRAINT chk_visits_no_paid_cancelled CHECK (NOT (lifecycle_status = 'cancelled' AND payment_status = 'paid')),
  CONSTRAINT chk_visits_paid_requires_completed CHECK (payment_status <> 'paid' OR lifecycle_status = 'completed'),
  CONSTRAINT chk_visits_complimentary_zero CHECK (
    (payment_method = 'complimentary' AND final_amount_paise = 0)
    OR (payment_method IS DISTINCT FROM 'complimentary' AND (payment_status <> 'paid' OR final_amount_paise > 0))
  ),
  CONSTRAINT chk_visits_payment_consistency CHECK (
    (payment_status = 'unpaid'
      AND paid_amount_paise = 0
      AND paid_at IS NULL
      AND payment_method IS NULL
      AND paid_confirmed_by IS NULL)
    OR (payment_status = 'paid'
      AND paid_amount_paise = final_amount_paise
      AND paid_at IS NOT NULL
      AND payment_method IS NOT NULL
      AND paid_confirmed_by IS NOT NULL)
    OR (payment_status = 'voided'
      AND lifecycle_status = 'cancelled')
  )
);

CREATE INDEX IF NOT EXISTS idx_visits_customer_created
  ON public.visits (customer_phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visits_lifecycle_payment
  ON public.visits (lifecycle_status, payment_status, created_at DESC);

DROP TRIGGER IF EXISTS trg_visits_updated_at ON public.visits;
CREATE TRIGGER trg_visits_updated_at
  BEFORE UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. public.visit_items — immutable historical service snapshots
CREATE TABLE IF NOT EXISTS public.visit_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id UUID NOT NULL REFERENCES public.visits(id) ON DELETE RESTRICT,
  service_id TEXT NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  service_name_en TEXT NOT NULL,
  service_name_ta TEXT,
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise >= 0),
  is_starting_price BOOLEAN NOT NULL DEFAULT FALSE,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 5 AND 480),
  resource_chair TEXT NOT NULL CHECK (resource_chair IN ('salon', 'bridal')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (visit_id, service_id)
);

CREATE INDEX IF NOT EXISTS idx_visit_items_visit_sort
  ON public.visit_items (visit_id, sort_order ASC);

-- 5. public.visit_requests — durable idempotency table (zero client policies)
CREATE TABLE IF NOT EXISTS public.visit_requests (
  request_id TEXT PRIMARY KEY CHECK (char_length(request_id) BETWEEN 8 AND 128),
  request_hash TEXT NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  visit_id UUID NOT NULL REFERENCES public.visits(id) ON DELETE RESTRICT,
  response_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours')
);

CREATE INDEX IF NOT EXISTS idx_visit_requests_expires
  ON public.visit_requests (expires_at);

-- 6. Reverse synchronization trigger: bookings.status -> visits.lifecycle_status
-- Keeps existing booking cancellation/completion RPCs consistent with linked visits.
CREATE OR REPLACE FUNCTION public.sync_booking_status_to_visit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_visit public.visits%ROWTYPE;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_visit
  FROM public.visits AS v
  WHERE v.booking_id = NEW.id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  -- Reverse sync checks:
  -- 1. Reject cancelling/rejecting a booking whose linked visit is already paid.
  -- 2. Void unpaid linked visits when booking is cancelled/rejected.
  -- 3. Reject premature completion of future appointments (Asia/Kolkata).
  IF NEW.status IN ('cancelled', 'rejected') THEN
    IF v_visit.payment_status = 'paid' THEN
      RAISE EXCEPTION 'Cannot cancel booking % because its linked visit % is already paid.', NEW.id, v_visit.id
        USING ERRCODE = 'P0001';
    END IF;
    IF v_visit.lifecycle_status IN ('registered', 'in_service') THEN
      UPDATE public.visits
      SET lifecycle_status = 'cancelled',
          payment_status = 'voided',
          cancelled_at = coalesce(cancelled_at, now())
      WHERE id = v_visit.id;
    END IF;
  ELSIF NEW.status = 'completed' THEN
    IF NEW.date > (now() AT TIME ZONE 'Asia/Kolkata')::DATE
       OR (NEW.date = (now() AT TIME ZONE 'Asia/Kolkata')::DATE
           AND NEW.time > extract(hour FROM (now() AT TIME ZONE 'Asia/Kolkata'))::INTEGER) THEN
      RAISE EXCEPTION 'PREMATURE_COMPLETION: cannot complete future appointment % before its scheduled Asia/Kolkata hour.', NEW.id
        USING ERRCODE = 'P0001';
    END IF;
    IF v_visit.lifecycle_status IN ('registered', 'in_service') THEN
      UPDATE public.visits
      SET lifecycle_status = 'completed',
          completed_at = coalesce(completed_at, now())
      WHERE id = v_visit.id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_sync_visit_status ON public.bookings;
CREATE TRIGGER trg_bookings_sync_visit_status
  AFTER UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.sync_booking_status_to_visit();

-- 7. RLS & Least-Privilege Grants (strictly admin-only SELECT; RPC-only writes)
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.visits FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.visit_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.visit_requests FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.visits TO authenticated;
GRANT SELECT ON TABLE public.visit_items TO authenticated;

DROP POLICY IF EXISTS visits_admin_select ON public.visits;
CREATE POLICY visits_admin_select ON public.visits
  FOR SELECT TO authenticated
  USING (public.is_studio_admin());

DROP POLICY IF EXISTS visit_items_admin_select ON public.visit_items;
CREATE POLICY visit_items_admin_select ON public.visit_items
  FOR SELECT TO authenticated
  USING (public.is_studio_admin());

-- Note: Explicitly DO NOT add visits, visit_items, visit_requests, or customers
-- to supabase_realtime publication (PII protection).

-- 8. RPC: Non-destructive customer lookup / registration
CREATE OR REPLACE FUNCTION public.admin_lookup_or_register_customer(
  p_phone TEXT,
  p_name TEXT DEFAULT NULL,
  p_preferred_chair TEXT DEFAULT 'salon'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_phone TEXT;
  v_name TEXT;
  v_chair TEXT;
  v_customer public.customers%ROWTYPE;
  v_inserted_phone TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  v_phone := public.normalize_indian_phone(p_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Invalid 10-digit Indian mobile number.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_customer
  FROM public.customers AS c
  WHERE c.phone = v_phone;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'status', 'found',
      'already_existed', true,
      'customer', jsonb_build_object(
        'phone', v_customer.phone,
        'name', v_customer.name,
        'vip', v_customer.vip,
        'preferred_chair', v_customer.preferred_chair,
        'tags', v_customer.tags,
        'notes', v_customer.notes,
        'created_at', v_customer.created_at,
        'updated_at', v_customer.updated_at
      )
    );
  END IF;

  v_name := btrim(coalesce(p_name, ''));
  IF char_length(v_name) < 2 THEN
    RETURN jsonb_build_object(
      'status', 'not_found',
      'already_existed', false,
      'phone', v_phone
    );
  END IF;

  v_chair := CASE WHEN p_preferred_chair = 'bridal' THEN 'bridal' ELSE 'salon' END;

  -- Non-destructive insert: NEVER overwrites an existing customer profile under race
  INSERT INTO public.customers (phone, name, preferred_chair)
  VALUES (v_phone, left(v_name, 80), v_chair)
  ON CONFLICT (phone) DO NOTHING
  RETURNING phone INTO v_inserted_phone;

  SELECT * INTO v_customer
  FROM public.customers AS c
  WHERE c.phone = v_phone;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_inserted_phone IS NOT NULL THEN 'created' ELSE 'found' END,
    'already_existed', (v_inserted_phone IS NULL),
    'customer', jsonb_build_object(
      'phone', v_customer.phone,
      'name', v_customer.name,
      'vip', v_customer.vip,
      'preferred_chair', v_customer.preferred_chair,
      'tags', v_customer.tags,
      'notes', v_customer.notes,
      'created_at', v_customer.created_at,
      'updated_at', v_customer.updated_at
    )
  );
END;
$$;

-- 9. RPC: Atomic visit registration (historical booking link OR multi-service slot allocation)
CREATE OR REPLACE FUNCTION public.admin_register_visit_atomic(
  p_request_id TEXT,
  p_source TEXT,
  p_timing TEXT,
  p_customer_phone TEXT,
  p_customer_name TEXT,
  p_service_ids TEXT[],
  p_chair TEXT,
  p_date DATE,
  p_time SMALLINT,
  p_notes TEXT DEFAULT '',
  p_discount_paise BIGINT DEFAULT 0,
  p_existing_booking_id TEXT DEFAULT NULL,
  p_reconciled_items JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_req_id TEXT := btrim(coalesce(p_request_id, ''));
  v_req_hash TEXT;
  v_idem public.visit_requests%ROWTYPE;
  v_phone TEXT;
  v_name TEXT;
  v_notes TEXT := left(btrim(coalesce(p_notes, '')), 500);
  v_unique_ids TEXT[];
  v_existing_booking public.bookings%ROWTYPE;
  v_existing_visit public.visits%ROWTYPE;
  v_existing_booking_id TEXT := nullif(btrim(coalesce(p_existing_booking_id, '')), '');
  v_svc public.services%ROWTYPE;
  v_svc_chair TEXT;
  v_has_salon BOOLEAN := FALSE;
  v_has_bridal BOOLEAN := FALSE;
  v_subtotal_paise BIGINT := 0;
  v_total_minutes INTEGER := 0;
  v_svc_count INTEGER := 0;
  v_discount_paise BIGINT := coalesce(p_discount_paise, 0);
  v_slot_count SMALLINT;
  v_settings public.site_settings%ROWTYPE;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_ist_now TIMESTAMP;
  v_ist_today DATE;
  v_ist_hour INTEGER;
  v_hr INTEGER;
  v_slot_key TEXT;
  v_slot_keys TEXT[] := '{}';
  v_start_epoch_ms BIGINT;
  v_booking_id TEXT;
  v_ref_code TEXT;
  v_pass_key TEXT;
  v_visit_id UUID;
  v_expired_ids TEXT[];
  v_first_service_id TEXT;
  v_combined_name TEXT := '';
  v_response JSONB;
  v_items_json JSONB := '[]'::JSONB;
  v_rec_item JSONB;
  v_rec_sid TEXT;
  v_rec_price BIGINT;
  v_rec_min INTEGER;
  v_rec_name TEXT;
  v_rec_seen TEXT[] := '{}';
  v_rec_sum_paise BIGINT := 0;
  v_rec_sum_min INTEGER := 0;
  v_actor UUID := auth.uid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_req_id) < 8 OR char_length(v_req_id) > 128 THEN
    RAISE EXCEPTION 'Valid request_id (8-128 chars) is required.' USING ERRCODE = '22023';
  END IF;

  IF p_source NOT IN ('walkin', 'phone', 'whatsapp', 'online') THEN
    RAISE EXCEPTION 'Invalid visit source.' USING ERRCODE = '22023';
  END IF;

  IF p_timing NOT IN ('now', 'scheduled') THEN
    RAISE EXCEPTION 'Invalid visit timing.' USING ERRCODE = '22023';
  END IF;

  IF v_discount_paise < 0 THEN
    RAISE EXCEPTION 'Discount must be non-negative.' USING ERRCODE = '22023';
  END IF;

  v_phone := public.normalize_indian_phone(p_customer_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Invalid 10-digit Indian mobile number.' USING ERRCODE = '22023';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF char_length(v_name) < 2 OR char_length(v_name) > 80 THEN
    RAISE EXCEPTION 'Customer name must be 2 to 80 characters.' USING ERRCODE = '22023';
  END IF;

  SELECT array_agg(DISTINCT btrim(s) ORDER BY btrim(s)) INTO v_unique_ids
  FROM unnest(coalesce(p_service_ids, '{}'::TEXT[])) AS s
  WHERE btrim(coalesce(s, '')) <> '';

  IF v_existing_booking_id IS NULL AND (v_unique_ids IS NULL OR cardinality(v_unique_ids) = 0) THEN
    RAISE EXCEPTION 'At least one service must be selected.' USING ERRCODE = '22023';
  END IF;

  -- Canonical idempotency digest covering ALL mutation-relevant fields
  v_req_hash := encode(
    extensions.digest(
      jsonb_build_object(
        'source', p_source,
        'timing', p_timing,
        'phone', v_phone,
        'customer_name', v_name,
        'service_ids', coalesce(v_unique_ids, '{}'::TEXT[]),
        'chair', p_chair,
        'date', p_date,
        'time', p_time,
        'notes', v_notes,
        'discount_paise', v_discount_paise,
        'existing_booking_id', v_existing_booking_id,
        'reconciled_items', p_reconciled_items
      )::TEXT,
      'sha256'
    ),
    'hex'
  );

  -- Canonical lock order step 0: idempotency serialization
  -- NOTE (DR-04): Do NOT auto-purge visit_requests rows on write — retaining
  -- request_id durably prevents an unresolved/delayed retry from silently
  -- creating a duplicate booking or visit after 24 hours.
  PERFORM pg_advisory_xact_lock(hashtext('visit_req:' || v_req_id));

  SELECT * INTO v_idem
  FROM public.visit_requests AS vr
  WHERE vr.request_id = v_req_id;

  IF FOUND THEN
    IF v_idem.actor_user_id <> v_actor THEN
      RAISE EXCEPTION 'Idempotency key belongs to another administrator.'
        USING ERRCODE = '42501';
    END IF;
    IF v_idem.request_hash <> v_req_hash THEN
      RAISE EXCEPTION 'Idempotency key conflict: request payload does not match original visit.'
        USING ERRCODE = '22023';
    END IF;
    RETURN v_idem.response_json;
  END IF;

  -- Canonical lock order step 1: reclaim expired holds (bookings -> booking_slots)
  SELECT array_agg(id) INTO v_expired_ids
  FROM (
    SELECT b.id
    FROM public.bookings AS b
    WHERE b.status = 'held'
      AND b.expires_at IS NOT NULL
      AND b.expires_at <= now()
    ORDER BY b.id ASC
    FOR UPDATE SKIP LOCKED
  ) AS expired;

  IF v_expired_ids IS NOT NULL AND array_length(v_expired_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots
    WHERE booking_id = ANY(v_expired_ids)
      AND status = 'held';
    UPDATE public.bookings
    SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_ids)
      AND status = 'held';
  END IF;

  -- Non-destructive customer ensure (never overwrites existing profile name)
  INSERT INTO public.customers (phone, name, preferred_chair)
  VALUES (v_phone, v_name, CASE WHEN p_chair = 'bridal' THEN 'bridal' ELSE 'salon' END)
  ON CONFLICT (phone) DO NOTHING;

  -- ==========================================================================
  -- BRANCH A: Link an existing booking using AUTHORITATIVE HISTORICAL values
  -- (NEVER reconstructs historical charges from today's public.services price!)
  -- ==========================================================================
  IF v_existing_booking_id IS NOT NULL THEN
    SELECT * INTO v_existing_booking
    FROM public.bookings AS b
    WHERE b.id = v_existing_booking_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Linked booking not found.' USING ERRCODE = 'P0002';
    END IF;

    IF v_existing_booking.status NOT IN ('held', 'confirmed') THEN
      RAISE EXCEPTION 'Only held or confirmed bookings can be linked to a visit.'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_existing_booking.status = 'held'
       AND v_existing_booking.expires_at IS NOT NULL
       AND v_existing_booking.expires_at <= now() THEN
      RAISE EXCEPTION 'Cannot link an expired hold.' USING ERRCODE = 'P0001';
    END IF;

    IF v_existing_booking.customer_phone IS DISTINCT FROM v_phone THEN
      RAISE EXCEPTION 'Linked booking belongs to a different customer mobile number.'
        USING ERRCODE = '22023';
    END IF;

    IF v_existing_booking.chair <> p_chair THEN
      RAISE EXCEPTION 'Linked booking chair does not match requested visit chair.'
        USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_existing_visit
    FROM public.visits AS v
    WHERE v.booking_id = v_existing_booking.id;

    IF FOUND THEN
      v_response := jsonb_build_object(
        'visit_id', v_existing_visit.id,
        'booking_id', v_existing_booking.id,
        'already_linked', true,
        'lifecycle_status', v_existing_visit.lifecycle_status,
        'payment_status', v_existing_visit.payment_status,
        'subtotal_paise', v_existing_visit.subtotal_paise,
        'discount_paise', v_existing_visit.discount_paise,
        'final_amount_paise', v_existing_visit.final_amount_paise
      );
      INSERT INTO public.visit_requests (request_id, request_hash, actor_user_id, visit_id, response_json)
      VALUES (v_req_id, v_req_hash, v_actor, v_existing_visit.id, v_response);
      RETURN v_response;
    END IF;

    v_booking_id := v_existing_booking.id;
    v_subtotal_paise := v_existing_booking.price_inr::BIGINT * 100;
    v_total_minutes := GREATEST(1, v_existing_booking.estimated_minutes);
    v_slot_count := GREATEST(
      1,
      coalesce(v_existing_booking.slot_count, ceil(v_total_minutes / 60.0)::SMALLINT)
    );

    IF v_discount_paise > v_subtotal_paise THEN
      RAISE EXCEPTION 'Discount exceeds authoritative historical booking total.'
        USING ERRCODE = '22023';
    END IF;

    -- Check if caller supplied explicit admin reconciliation items
    IF p_reconciled_items IS NOT NULL THEN
      IF jsonb_typeof(p_reconciled_items) <> 'array' OR jsonb_array_length(p_reconciled_items) = 0 THEN
        RAISE EXCEPTION 'RECONCILIATION_REQUIRED: reconciled_items must be a non-empty JSON array.'
          USING ERRCODE = '22023';
      END IF;

      FOR v_rec_item IN SELECT value FROM jsonb_array_elements(p_reconciled_items) LOOP
        v_rec_sid := btrim(coalesce(v_rec_item->>'service_id', ''));
        v_rec_name := btrim(coalesce(v_rec_item->>'service_name_en', ''));
        IF v_rec_sid = '' OR v_rec_name = '' THEN
          RAISE EXCEPTION 'RECONCILIATION_REQUIRED: each reconciled item requires service_id and service_name_en.'
            USING ERRCODE = '22023';
        END IF;
        IF v_rec_sid = ANY(v_rec_seen) THEN
          RAISE EXCEPTION 'RECONCILIATION_REQUIRED: duplicate service_id % in reconciled_items.', v_rec_sid
            USING ERRCODE = '22023';
        END IF;
        v_rec_seen := array_append(v_rec_seen, v_rec_sid);

        v_rec_price := (v_rec_item->>'unit_price_paise')::BIGINT;
        v_rec_min := (v_rec_item->>'duration_minutes')::INTEGER;
        IF v_rec_price IS NULL OR v_rec_price < 0 OR v_rec_min IS NULL OR v_rec_min < 5 OR v_rec_min > 480 THEN
          RAISE EXCEPTION 'RECONCILIATION_REQUIRED: invalid price or duration in reconciled_items.'
            USING ERRCODE = '22023';
        END IF;

        IF NOT EXISTS (SELECT 1 FROM public.services AS s WHERE s.id = v_rec_sid) THEN
          RAISE EXCEPTION 'RECONCILIATION_REQUIRED: unknown service_id %.', v_rec_sid
            USING ERRCODE = '22023';
        END IF;

        v_rec_sum_paise := v_rec_sum_paise + v_rec_price;
        v_rec_sum_min := v_rec_sum_min + v_rec_min;

        v_items_json := v_items_json || jsonb_build_array(
          jsonb_build_object(
            'service_id', v_rec_sid,
            'service_name_en', v_rec_name,
            'service_name_ta', nullif(btrim(coalesce(v_rec_item->>'service_name_ta', '')), ''),
            'unit_price_paise', v_rec_price,
            'is_starting_price', coalesce((v_rec_item->>'is_starting_price')::BOOLEAN, FALSE),
            'duration_minutes', v_rec_min,
            'resource_chair', v_existing_booking.chair,
            'sort_order', array_length(v_rec_seen, 1) * 10
          )
        );
      END LOOP;

      IF v_rec_sum_paise <> v_subtotal_paise OR v_rec_sum_min <> v_total_minutes THEN
        RAISE EXCEPTION 'RECONCILIATION_REQUIRED: reconciled item totals (paise=%, min=%) must exactly match historical booking (paise=%, min=%).',
          v_rec_sum_paise, v_rec_sum_min, v_subtotal_paise, v_total_minutes
          USING ERRCODE = 'P0001';
      END IF;
    ELSE
      -- Single-service legacy booking can be snapshotted directly from bookings row.
      -- Multi-service legacy bookings (combined ' + ' name) MUST be reconciled explicitly.
      IF position(' + ' IN v_existing_booking.service_name) > 0
         OR (v_unique_ids IS NOT NULL AND cardinality(v_unique_ids) > 1) THEN
        RAISE EXCEPTION 'RECONCILIATION_REQUIRED: multi-service historical booking lacks per-service price snapshots; supply reconciled_items matching total % paise and % min.',
          v_subtotal_paise, v_total_minutes
          USING ERRCODE = 'P0001';
      END IF;

      v_items_json := jsonb_build_array(
        jsonb_build_object(
          'service_id', v_existing_booking.service_id,
          'service_name_en', v_existing_booking.service_name,
          'service_name_ta', NULL,
          'unit_price_paise', v_subtotal_paise,
          'is_starting_price', FALSE,
          'duration_minutes', v_total_minutes,
          'resource_chair', v_existing_booking.chair,
          'sort_order', 10
        )
      );
    END IF;

  ELSE
    -- ========================================================================
    -- BRANCH B: New visit + atomic multi-service booking & slot allocation
    -- ========================================================================
    IF p_date IS NULL OR p_time IS NULL THEN
      RAISE EXCEPTION 'Appointment date and time are required.' USING ERRCODE = '22023';
    END IF;

    IF p_chair NOT IN ('salon', 'bridal') THEN
      RAISE EXCEPTION 'Invalid chair selection.' USING ERRCODE = '22023';
    END IF;

    -- Asia/Kolkata time validation for immediate walk-ins & future scheduled visits
    v_ist_now := now() AT TIME ZONE 'Asia/Kolkata';
    v_ist_today := v_ist_now::DATE;
    v_ist_hour := extract(hour FROM v_ist_now)::INTEGER;

    IF p_timing = 'scheduled' THEN
      IF p_date < v_ist_today THEN
        RAISE EXCEPTION 'Scheduled appointment date cannot be in the past (Asia/Kolkata).'
          USING ERRCODE = 'P0001';
      END IF;
      IF p_date = v_ist_today AND p_time <= v_ist_hour THEN
        RAISE EXCEPTION 'Scheduled appointment time must be in a future hour (Asia/Kolkata).'
          USING ERRCODE = 'P0001';
      END IF;
    ELSE
      -- Explicit immediate walk-in rule: must target current IST date & current IST hour block
      IF p_date <> v_ist_today OR p_time <> v_ist_hour THEN
        RAISE EXCEPTION 'Immediate walk-in must target the current Asia/Kolkata date (%) and hour (%).',
          v_ist_today, v_ist_hour
          USING ERRCODE = 'P0001';
      END IF;
    END IF;

    -- Canonical lock order step 2: lock services FOR SHARE in ascending ID order
    FOR v_svc IN
      SELECT *
      FROM public.services AS s
      WHERE s.id = ANY(v_unique_ids)
        AND s.published = TRUE
      ORDER BY s.id ASC
      FOR SHARE
    LOOP
      v_svc_count := v_svc_count + 1;
      IF v_first_service_id IS NULL THEN
        v_first_service_id := v_svc.id;
        v_combined_name := v_svc.name;
      ELSE
        v_combined_name := v_combined_name || ' + ' || v_svc.name;
      END IF;

      IF (
        v_svc.id LIKE 'mk-%'
        OR v_svc.id IN ('hd-bridal', 'muhurtham-bridal', 'reception-glam', 'party-event-look')
        OR (lower(v_svc.name) ~ '(bridal|muhurtham|reception|engagement|airbrush|party makeover)'
            AND lower(v_svc.name) NOT LIKE '%pre-bridal%'
            AND lower(v_svc.name) NOT LIKE '%pre bridal%')
      ) THEN
        v_svc_chair := 'bridal';
        v_has_bridal := TRUE;
      ELSE
        v_svc_chair := 'salon';
        v_has_salon := TRUE;
      END IF;

      v_subtotal_paise := v_subtotal_paise + (v_svc.price::BIGINT * 100);
      v_total_minutes := v_total_minutes + v_svc.estimated_minutes;

      v_items_json := v_items_json || jsonb_build_array(
        jsonb_build_object(
          'service_id', v_svc.id,
          'service_name_en', v_svc.name,
          'service_name_ta', v_svc.name_ta,
          'unit_price_paise', v_svc.price::BIGINT * 100,
          'is_starting_price', v_svc.is_onwards,
          'duration_minutes', v_svc.estimated_minutes,
          'resource_chair', v_svc_chair,
          'sort_order', v_svc.sort_order
        )
      );
    END LOOP;

    IF v_svc_count <> cardinality(v_unique_ids) THEN
      RAISE EXCEPTION 'One or more selected services are unknown or unpublished.'
        USING ERRCODE = '22023';
    END IF;

    IF v_has_salon AND v_has_bridal THEN
      RAISE EXCEPTION 'MIXED_RESOURCE_NOT_SUPPORTED: split salon and bridal services into linked appointments.'
        USING ERRCODE = '22023';
    END IF;

    IF (v_has_bridal AND p_chair <> 'bridal') OR (v_has_salon AND p_chair <> 'salon') THEN
      RAISE EXCEPTION 'Selected services do not match the requested chair resource.'
        USING ERRCODE = '22023';
    END IF;

    IF v_discount_paise > v_subtotal_paise THEN
      RAISE EXCEPTION 'Discount exceeds authoritative subtotal.' USING ERRCODE = '22023';
    END IF;

    IF v_total_minutes > 360 THEN
      RAISE EXCEPTION 'Total duration exceeds 360-minute single-appointment limit.'
        USING ERRCODE = '22023';
    END IF;

    v_slot_count := GREATEST(1, ceil(v_total_minutes / 60.0)::SMALLINT);

    SELECT * INTO v_settings FROM public.site_settings LIMIT 1;
    v_open_hour := CASE WHEN p_chair = 'bridal' THEN coalesce(v_settings.bridal_open_hour, 4) ELSE coalesce(v_settings.salon_open_hour, 9) END;
    v_close_hour := CASE WHEN p_chair = 'bridal' THEN coalesce(v_settings.bridal_close_hour, 21) ELSE coalesce(v_settings.salon_close_hour, 21) END;

    IF p_time < v_open_hour OR (p_time + v_slot_count) > v_close_hour THEN
      RAISE EXCEPTION 'Selected time exceeds studio operating hours.' USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.holidays AS h
      WHERE h.date = p_date AND h.published = TRUE AND h.chair_scope IN ('all', p_chair)
    ) THEN
      RAISE EXCEPTION 'Studio is closed for a holiday on this date.' USING ERRCODE = 'P0001';
    END IF;

    v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;

    FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
      IF EXISTS (
        SELECT 1 FROM public.blocked_slots AS bs
        WHERE bs.date = p_date AND bs.time = v_hr AND bs.chair = p_chair
      ) THEN
        RAISE EXCEPTION 'One or more required slots are blocked.' USING ERRCODE = 'P0001';
      END IF;
      v_slot_keys := array_append(
        v_slot_keys,
        to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00'
      );
    END LOOP;

    v_booking_id := 'bk_' || replace(gen_random_uuid()::TEXT, '-', '');
    v_ref_code := 'BB-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 6));
    v_pass_key := v_ref_code || '_' || v_phone;
    v_slot_key := v_slot_keys[1];

    INSERT INTO public.bookings (
      id, reference_code, pass_key, chair, date, time, slot_count, slot_key, slot_keys,
      estimated_minutes, start_epoch_ms, service_id, service_name, price_inr, price_label,
      customer_name, customer_phone, customer_id, notes, status, source, payment_terms, expires_at
    ) VALUES (
      v_booking_id, v_ref_code, v_pass_key, p_chair, p_date, p_time, v_slot_count, v_slot_key, v_slot_keys,
      v_total_minutes, v_start_epoch_ms, v_first_service_id, left(v_combined_name, 200),
      (v_subtotal_paise / 100)::INTEGER, '₹' || to_char((v_subtotal_paise / 100)::INTEGER, 'FM999,999,990'),
      v_name, v_phone, v_phone, v_notes,
      'confirmed', p_source, 'pay_at_studio', NULL
    );

    -- UNIQUE(date, time, chair) stops concurrent double-booking atomically
    FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
      INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
      VALUES (
        p_date, v_hr, p_chair,
        to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
        'confirmed', v_booking_id, NULL
      );
    END LOOP;
  END IF;

  -- Create visit record (payment ALWAYS starts unpaid; scheduled visits never require payment)
  INSERT INTO public.visits (
    customer_phone, booking_id, source, timing, lifecycle_status, payment_status,
    subtotal_paise, discount_paise, final_amount_paise, paid_amount_paise,
    total_duration_minutes, resource_chair, notes, registered_by
  ) VALUES (
    v_phone, v_booking_id, p_source, p_timing, 'registered', 'unpaid',
    v_subtotal_paise, v_discount_paise, v_subtotal_paise - v_discount_paise, 0,
    v_total_minutes, p_chair, v_notes, v_actor
  )
  RETURNING id INTO v_visit_id;

  -- Persist immutable line-item snapshots
  INSERT INTO public.visit_items (
    visit_id, service_id, service_name_en, service_name_ta,
    unit_price_paise, is_starting_price, duration_minutes, resource_chair, sort_order
  )
  SELECT
    v_visit_id,
    item->>'service_id',
    item->>'service_name_en',
    nullif(item->>'service_name_ta', ''),
    (item->>'unit_price_paise')::BIGINT,
    coalesce((item->>'is_starting_price')::BOOLEAN, FALSE),
    (item->>'duration_minutes')::INTEGER,
    item->>'resource_chair',
    coalesce((item->>'sort_order')::INTEGER, 0)
  FROM jsonb_array_elements(v_items_json) AS item;

  v_response := jsonb_build_object(
    'visit_id', v_visit_id,
    'booking_id', v_booking_id,
    'customer_phone', v_phone,
    'already_linked', false,
    'lifecycle_status', 'registered',
    'payment_status', 'unpaid',
    'resource_chair', p_chair,
    'slot_count', v_slot_count,
    'total_duration_minutes', v_total_minutes,
    'subtotal_paise', v_subtotal_paise,
    'discount_paise', v_discount_paise,
    'final_amount_paise', v_subtotal_paise - v_discount_paise,
    'items', v_items_json
  );

  INSERT INTO public.visit_requests (request_id, request_hash, actor_user_id, visit_id, response_json)
  VALUES (v_req_id, v_req_hash, v_actor, v_visit_id, v_response);

  RETURN v_response;
END;
$$;

-- 10. RPC: Transition visit lifecycle atomically (synced with linked booking)
CREATE OR REPLACE FUNCTION public.admin_transition_visit_lifecycle(
  p_visit_id UUID,
  p_target_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_visit public.visits%ROWTYPE;
  v_booking public.bookings%ROWTYPE;
  v_ist_now TIMESTAMP;
  v_ist_today DATE;
  v_ist_hour INTEGER;
  v_actor UUID := auth.uid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  IF p_target_status NOT IN ('in_service', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid target lifecycle status.' USING ERRCODE = '22023';
  END IF;

  -- Lock linked booking first if present (consistent bookings -> visits order)
  SELECT * INTO v_visit FROM public.visits AS v WHERE v.id = p_visit_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_visit.booking_id IS NOT NULL THEN
    SELECT * INTO v_booking FROM public.bookings AS b WHERE b.id = v_visit.booking_id FOR UPDATE;
  END IF;

  SELECT * INTO v_visit FROM public.visits AS v WHERE v.id = p_visit_id FOR UPDATE;

  IF v_visit.lifecycle_status = p_target_status THEN
    RETURN jsonb_build_object(
      'visit_id', v_visit.id,
      'lifecycle_status', v_visit.lifecycle_status,
      'payment_status', v_visit.payment_status,
      'changed', false
    );
  END IF;

  IF v_visit.lifecycle_status NOT IN ('registered', 'in_service') THEN
    RAISE EXCEPTION 'Cannot transition visit from terminal state %.', v_visit.lifecycle_status
      USING ERRCODE = 'P0001';
  END IF;

  IF v_visit.lifecycle_status = 'in_service' AND p_target_status NOT IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid transition from in_service to %.', p_target_status
      USING ERRCODE = 'P0001';
  END IF;

  IF p_target_status = 'cancelled' THEN
    IF v_visit.payment_status = 'paid' THEN
      RAISE EXCEPTION 'Paid visits cannot be cancelled before refund/void.'
        USING ERRCODE = 'P0001';
    END IF;
    UPDATE public.visits
    SET lifecycle_status = 'cancelled',
        payment_status = 'voided',
        cancelled_at = now(),
        cancelled_by = v_actor
    WHERE id = v_visit.id
    RETURNING * INTO v_visit;

    IF v_visit.booking_id IS NOT NULL THEN
      DELETE FROM public.booking_slots WHERE booking_id = v_visit.booking_id;
      UPDATE public.bookings SET status = 'cancelled', expires_at = NULL WHERE id = v_visit.booking_id;
    END IF;
  ELSIF p_target_status = 'in_service' THEN
    IF v_booking.id IS NOT NULL THEN
      IF v_booking.status NOT IN ('held', 'confirmed') THEN
        RAISE EXCEPTION 'Cannot start service for booking in status %.', v_booking.status
          USING ERRCODE = 'P0001';
      END IF;
      IF v_booking.status = 'held' AND v_booking.expires_at IS NOT NULL AND v_booking.expires_at <= now() THEN
        RAISE EXCEPTION 'Cannot start service for an expired hold.' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    UPDATE public.visits
    SET lifecycle_status = 'in_service',
        service_started_at = coalesce(service_started_at, now())
    WHERE id = v_visit.id
    RETURNING * INTO v_visit;
  ELSIF p_target_status = 'completed' THEN
    IF v_booking.id IS NOT NULL THEN
      IF v_booking.status NOT IN ('held', 'confirmed') THEN
        RAISE EXCEPTION 'Cannot complete visit for booking in status %.', v_booking.status
          USING ERRCODE = 'P0001';
      END IF;
      IF v_booking.status = 'held' AND v_booking.expires_at IS NOT NULL AND v_booking.expires_at <= now() THEN
        RAISE EXCEPTION 'Cannot complete visit for an expired hold.' USING ERRCODE = 'P0001';
      END IF;
      v_ist_now := now() AT TIME ZONE 'Asia/Kolkata';
      v_ist_today := v_ist_now::DATE;
      v_ist_hour := extract(hour FROM v_ist_now)::INTEGER;
      IF v_booking.date > v_ist_today OR (v_booking.date = v_ist_today AND v_booking.time > v_ist_hour) THEN
        RAISE EXCEPTION 'PREMATURE_COMPLETION: cannot complete future appointment before its scheduled Asia/Kolkata hour.'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
    UPDATE public.visits
    SET lifecycle_status = 'completed',
        completed_at = now()
    WHERE id = v_visit.id
    RETURNING * INTO v_visit;

    IF v_visit.booking_id IS NOT NULL THEN
      UPDATE public.bookings SET status = 'completed', expires_at = NULL WHERE id = v_visit.booking_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'visit_id', v_visit.id,
    'lifecycle_status', v_visit.lifecycle_status,
    'payment_status', v_visit.payment_status,
    'changed', true
  );
END;
$$;

-- 11. RPC: Payment confirmation (requires completed service; rejects conflicting retries; handles ₹0 complimentary)
CREATE OR REPLACE FUNCTION public.admin_confirm_visit_payment(
  p_visit_id UUID,
  p_payment_method TEXT,
  p_expected_final_paise BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_visit public.visits%ROWTYPE;
  v_actor UUID := auth.uid();
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_studio_admin() THEN
    RAISE EXCEPTION 'Administrator access required.' USING ERRCODE = '42501';
  END IF;

  IF p_payment_method NOT IN ('cash', 'upi', 'card', 'complimentary') THEN
    RAISE EXCEPTION 'Invalid payment method.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_visit
  FROM public.visits AS v
  WHERE v.id = p_visit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_visit.lifecycle_status = 'cancelled' THEN
    RAISE EXCEPTION 'Cancelled visits cannot be marked paid.' USING ERRCODE = 'P0001';
  END IF;

  IF v_visit.lifecycle_status <> 'completed' THEN
    RAISE EXCEPTION 'PAYMENT_REQUIRES_COMPLETION: service must be completed before confirming payment.'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_visit.payment_status = 'paid' THEN
    IF v_visit.payment_method IS DISTINCT FROM p_payment_method
       OR v_visit.paid_amount_paise IS DISTINCT FROM p_expected_final_paise THEN
      RAISE EXCEPTION 'PAYMENT_RETRY_CONFLICT: visit already paid with method % and amount % paise.',
        v_visit.payment_method, v_visit.paid_amount_paise
        USING ERRCODE = '22023';
    END IF;
    RETURN jsonb_build_object(
      'visit_id', v_visit.id,
      'payment_status', 'paid',
      'already_paid', true,
      'paid_amount_paise', v_visit.paid_amount_paise,
      'payment_method', v_visit.payment_method,
      'paid_at', v_visit.paid_at
    );
  END IF;

  IF v_visit.payment_status <> 'unpaid' THEN
    RAISE EXCEPTION 'Payment cannot be confirmed from state %.', v_visit.payment_status
      USING ERRCODE = 'P0001';
  END IF;

  IF p_expected_final_paise IS DISTINCT FROM v_visit.final_amount_paise THEN
    RAISE EXCEPTION 'Expected amount does not match authoritative visit total.'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_visit.final_amount_paise = 0 AND p_payment_method <> 'complimentary' THEN
    RAISE EXCEPTION 'Zero-value visits must be confirmed using payment method complimentary.'
      USING ERRCODE = '22023';
  END IF;

  IF v_visit.final_amount_paise > 0 AND p_payment_method = 'complimentary' THEN
    RAISE EXCEPTION 'Complimentary payment method is permitted only when final amount is 0 paise.'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.visits
  SET payment_status = 'paid',
      payment_method = p_payment_method,
      paid_amount_paise = v_visit.final_amount_paise,
      paid_at = now(),
      paid_confirmed_by = v_actor
  WHERE id = v_visit.id
  RETURNING * INTO v_visit;

  RETURN jsonb_build_object(
    'visit_id', v_visit.id,
    'payment_status', 'paid',
    'already_paid', false,
    'paid_amount_paise', v_visit.paid_amount_paise,
    'payment_method', v_visit.payment_method,
    'paid_at', v_visit.paid_at
  );
END;
$$;

-- 12. Explicit RPC execution grants
REVOKE ALL ON FUNCTION public.admin_lookup_or_register_customer(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_lookup_or_register_customer(TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_register_visit_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, DATE, SMALLINT, TEXT, BIGINT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_register_visit_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, DATE, SMALLINT, TEXT, BIGINT, TEXT, JSONB) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_transition_visit_lifecycle(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_transition_visit_lifecycle(UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_confirm_visit_payment(UUID, TEXT, BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_visit_payment(UUID, TEXT, BIGINT) TO authenticated, service_role;

-- ============================================================================
-- ROLLBACK STRATEGY (Manual — only if approved candidate must be reverted)
--   DROP TRIGGER IF EXISTS trg_bookings_sync_visit_status ON public.bookings;
--   DROP FUNCTION IF EXISTS public.sync_booking_status_to_visit();
--   DROP FUNCTION IF EXISTS public.admin_confirm_visit_payment(UUID, TEXT, BIGINT);
--   DROP FUNCTION IF EXISTS public.admin_transition_visit_lifecycle(UUID, TEXT);
--   DROP FUNCTION IF EXISTS public.admin_register_visit_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, DATE, SMALLINT, TEXT, BIGINT, TEXT, JSONB);
--   DROP FUNCTION IF EXISTS public.admin_lookup_or_register_customer(TEXT, TEXT, TEXT);
--   DROP TABLE IF EXISTS public.visit_requests;
--   DROP TABLE IF EXISTS public.visit_items;
--   DROP TABLE IF EXISTS public.visits;
-- ============================================================================
