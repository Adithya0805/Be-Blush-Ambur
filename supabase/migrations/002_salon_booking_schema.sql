-- ============================================================================
-- BE BLUSH BEAUTY SALON & ACADEMY — SUPABASE PRODUCTION SCHEMA, RLS & RPCs
-- Replaces Firebase Firestore & App Check. Preserves Phase 1 onboarding tables.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Safely preserve Phase 1 onboarding `services` table if 001_phase1_requirements.sql
-- was already applied on this database (onboarding uses submission_id).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'services'
      AND column_name = 'submission_id'
  ) THEN
    ALTER TABLE public.services RENAME TO onboarding_services;
  END IF;
END $$;

-- ============================================================================
-- 1. ADMINS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_studio_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins WHERE user_id = auth.uid()
  );
$$;

-- ============================================================================
-- 2. CATEGORIES & SERVICES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  short_label TEXT NOT NULL,
  short_label_ta TEXT,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  category_label TEXT NOT NULL,
  subgroup_title TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  name_ta TEXT,
  price INTEGER NOT NULL CHECK (price >= 0 AND price <= 500000),
  price_display TEXT NOT NULL,
  is_onwards BOOLEAN NOT NULL DEFAULT FALSE,
  qualifier TEXT,
  waxing_variant TEXT CHECK (waxing_variant IS NULL OR waxing_variant IN ('hot', 'flavour', 'rollon')),
  booking_service_id TEXT NOT NULL DEFAULT 'hydrafacial',
  estimated_minutes INTEGER NOT NULL DEFAULT 60 CHECK (estimated_minutes BETWEEN 5 AND 480),
  is_regular_essential BOOLEAN NOT NULL DEFAULT FALSE,
  is_effective_pick BOOLEAN NOT NULL DEFAULT FALSE,
  benefit_hint TEXT,
  benefit_hint_ta TEXT,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_published_sort
  ON public.services (published, sort_order);

-- ============================================================================
-- 3. SITE SETTINGS, OFFERS, HOLIDAYS, BLOCKED SLOTS, GALLERY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id TEXT PRIMARY KEY DEFAULT 'site',
  published BOOLEAN NOT NULL DEFAULT TRUE,
  studio_name TEXT NOT NULL,
  tagline_en TEXT NOT NULL DEFAULT '',
  tagline_ta TEXT NOT NULL DEFAULT '',
  phone_primary TEXT NOT NULL,
  phone_secondary TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL,
  address_line TEXT NOT NULL,
  city_short TEXT NOT NULL,
  instagram_handle TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  maps_url TEXT NOT NULL DEFAULT '',
  salon_open_hour SMALLINT NOT NULL DEFAULT 9 CHECK (salon_open_hour BETWEEN 4 AND 20),
  salon_close_hour SMALLINT NOT NULL DEFAULT 21 CHECK (salon_close_hour BETWEEN 5 AND 22),
  bridal_open_hour SMALLINT NOT NULL DEFAULT 4 CHECK (bridal_open_hour BETWEEN 4 AND 20),
  bridal_close_hour SMALLINT NOT NULL DEFAULT 21 CHECK (bridal_close_hour BETWEEN 5 AND 22),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.offers (
  id TEXT PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  kicker_en TEXT NOT NULL DEFAULT '',
  kicker_ta TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL DEFAULT '',
  highlight_en TEXT NOT NULL DEFAULT '',
  highlight_ta TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  subtitle_ta TEXT NOT NULL DEFAULT '',
  cta_en TEXT NOT NULL DEFAULT 'Book An Appointment',
  cta_ta TEXT NOT NULL DEFAULT 'நேரம் முன்பதிவு செய்க',
  booking_service_id TEXT NOT NULL DEFAULT 'mk-hd',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  chair_scope TEXT NOT NULL DEFAULT 'all' CHECK (chair_scope IN ('all', 'salon', 'bridal')),
  label TEXT NOT NULL,
  label_ta TEXT,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (date, chair_scope)
);

CREATE TABLE IF NOT EXISTS public.blocked_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  time SMALLINT NOT NULL CHECK (time BETWEEN 4 AND 20),
  chair TEXT NOT NULL CHECK (chair IN ('salon', 'bridal')),
  reason TEXT NOT NULL DEFAULT 'Blocked by studio',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (date, time, chair)
);

CREATE TABLE IF NOT EXISTS public.gallery (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kicker TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'bridal' CHECK (category IN ('bridal', 'hair', 'skincare', 'transformations', 'salon')),
  category_label TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price_label TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  image_alt TEXT NOT NULL DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. BOOKINGS, BOOKING SLOTS (UNIQUE DATE/TIME/CHAIR), WAITLIST
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  pass_key TEXT NOT NULL,
  chair TEXT NOT NULL CHECK (chair IN ('salon', 'bridal')),
  date DATE NOT NULL,
  time SMALLINT NOT NULL CHECK (time BETWEEN 4 AND 20),
  slot_count SMALLINT NOT NULL DEFAULT 1 CHECK (slot_count BETWEEN 1 AND 6),
  slot_key TEXT NOT NULL,
  slot_keys TEXT[] NOT NULL DEFAULT '{}',
  estimated_minutes INTEGER NOT NULL DEFAULT 60,
  start_epoch_ms BIGINT NOT NULL,
  service_id TEXT NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  service_name TEXT NOT NULL,
  price_inr INTEGER NOT NULL DEFAULT 0,
  price_label TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'confirmed', 'rejected', 'cancelled', 'completed')),
  source TEXT NOT NULL DEFAULT 'online' CHECK (source IN ('online', 'walkin', 'waitlist')),
  payment_terms TEXT NOT NULL DEFAULT 'pay_at_studio',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON public.bookings (date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_phone ON public.bookings (customer_phone);

CREATE TABLE IF NOT EXISTS public.booking_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  time SMALLINT NOT NULL CHECK (time BETWEEN 4 AND 20),
  chair TEXT NOT NULL CHECK (chair IN ('salon', 'bridal')),
  slot_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'confirmed')),
  booking_id TEXT NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (date, time, chair)
);

CREATE INDEX IF NOT EXISTS idx_booking_slots_date ON public.booking_slots (date);

CREATE TABLE IF NOT EXISTS public.waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  chair TEXT NOT NULL CHECK (chair IN ('salon', 'bridal')),
  preferred_window TEXT NOT NULL DEFAULT 'morning',
  service_id TEXT NOT NULL,
  service_name TEXT NOT NULL,
  price_label TEXT NOT NULL DEFAULT '',
  estimated_minutes INTEGER NOT NULL DEFAULT 60,
  slot_count SMALLINT NOT NULL DEFAULT 1,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'contacted', 'booked', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_waitlist_date_status ON public.waitlist (date, status);

-- ============================================================================
-- 5. UPDATED_AT TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'categories', 'services', 'site_settings', 'offers', 'gallery',
    'bookings', 'booking_slots', 'waitlist'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (STRICT PUBLIC READ / ADMIN WRITE)
-- ============================================================================
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

-- admins: only self-read, zero client writes
DROP POLICY IF EXISTS admins_select_self ON public.admins;
CREATE POLICY admins_select_self ON public.admins
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- categories
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT TO anon, authenticated
  USING (published = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- services
DROP POLICY IF EXISTS services_public_read ON public.services;
CREATE POLICY services_public_read ON public.services
  FOR SELECT TO anon, authenticated
  USING (published = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS services_admin_write ON public.services;
CREATE POLICY services_admin_write ON public.services
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- site_settings
DROP POLICY IF EXISTS site_settings_public_read ON public.site_settings;
CREATE POLICY site_settings_public_read ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (published = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS site_settings_admin_write ON public.site_settings;
CREATE POLICY site_settings_admin_write ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- offers
DROP POLICY IF EXISTS offers_public_read ON public.offers;
CREATE POLICY offers_public_read ON public.offers
  FOR SELECT TO anon, authenticated
  USING (enabled = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS offers_admin_write ON public.offers;
CREATE POLICY offers_admin_write ON public.offers
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- holidays
DROP POLICY IF EXISTS holidays_public_read ON public.holidays;
CREATE POLICY holidays_public_read ON public.holidays
  FOR SELECT TO anon, authenticated
  USING (published = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS holidays_admin_write ON public.holidays;
CREATE POLICY holidays_admin_write ON public.holidays
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- blocked_slots (non-PII availability)
DROP POLICY IF EXISTS blocked_slots_public_read ON public.blocked_slots;
CREATE POLICY blocked_slots_public_read ON public.blocked_slots
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS blocked_slots_admin_write ON public.blocked_slots;
CREATE POLICY blocked_slots_admin_write ON public.blocked_slots
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- gallery
DROP POLICY IF EXISTS gallery_public_read ON public.gallery;
CREATE POLICY gallery_public_read ON public.gallery
  FOR SELECT TO anon, authenticated
  USING (published = TRUE OR public.is_studio_admin());

DROP POLICY IF EXISTS gallery_admin_write ON public.gallery;
CREATE POLICY gallery_admin_write ON public.gallery
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- booking_slots (non-PII availability only)
DROP POLICY IF EXISTS booking_slots_public_read ON public.booking_slots;
CREATE POLICY booking_slots_public_read ON public.booking_slots
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS booking_slots_admin_write ON public.booking_slots;
CREATE POLICY booking_slots_admin_write ON public.booking_slots
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- bookings (strictly admin-only; public uses SECURITY DEFINER RPCs)
DROP POLICY IF EXISTS bookings_admin_only ON public.bookings;
CREATE POLICY bookings_admin_only ON public.bookings
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- waitlist (strictly admin-only; public inserts via SECURITY DEFINER RPC)
DROP POLICY IF EXISTS waitlist_admin_only ON public.waitlist;
CREATE POLICY waitlist_admin_only ON public.waitlist
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- ============================================================================
-- 7. BOOKING & PASS SECURITY DEFINER RPC FUNCTIONS
-- ============================================================================

-- Helper to normalize Indian 10-digit phone numbers inside PostgreSQL
CREATE OR REPLACE FUNCTION public.normalize_indian_phone(p_phone TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  digits TEXT;
BEGIN
  digits := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  IF length(digits) = 12 AND left(digits, 2) = '91' THEN
    digits := right(digits, 10);
  ELSIF length(digits) = 11 AND left(digits, 1) = '0' THEN
    digits := right(digits, 10);
  END IF;
  IF length(digits) = 10 AND left(digits, 1) IN ('6', '7', '8', '9') THEN
    RETURN digits;
  END IF;
  RETURN NULL;
END;
$$;

-- Customer Booking RPC:
-- 1. Releases expired holds (> 3 hours) inline (no cron)
-- 2. Validates studio hours, holidays, blocked_slots, and service existence/price from DB
-- 3. Inserts bookings + booking_slots atomically (UNIQUE(date, time, chair) stops double booking)
CREATE OR REPLACE FUNCTION public.create_booking_request(
  p_date DATE,
  p_time SMALLINT,
  p_chair TEXT,
  p_slot_count SMALLINT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT;
  v_name TEXT;
  v_svc RECORD;
  v_settings RECORD;
  v_open_hour SMALLINT;
  v_close_hour SMALLINT;
  v_slot_count SMALLINT;
  v_hr INTEGER;
  v_booking_id TEXT;
  v_ref_code TEXT;
  v_pass_key TEXT;
  v_slot_key TEXT;
  v_slot_keys TEXT[] := '{}';
  v_start_epoch_ms BIGINT;
  v_expires_at TIMESTAMPTZ := now() + interval '3 hours';
  v_expired_booking_ids TEXT[];
BEGIN
  IF p_chair NOT IN ('salon', 'bridal') THEN
    RAISE EXCEPTION 'Invalid chair selection.';
  END IF;

  v_name := btrim(coalesce(p_customer_name, ''));
  IF length(v_name) < 2 THEN
    RAISE EXCEPTION 'Please enter your full name.';
  END IF;

  v_phone := public.normalize_indian_phone(p_customer_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.';
  END IF;

  -- 1. Release expired holds (> 3 hours) inline without cron
  SELECT array_agg(DISTINCT booking_id) INTO v_expired_booking_ids
  FROM public.booking_slots
  WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

  IF v_expired_booking_ids IS NOT NULL AND array_length(v_expired_booking_ids, 1) > 0 THEN
    DELETE FROM public.booking_slots
    WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

    UPDATE public.bookings
    SET status = 'cancelled', expires_at = NULL
    WHERE id = ANY(v_expired_booking_ids) AND status = 'held';
  END IF;

  -- 2. Fetch authoritative service & price from DB
  SELECT * INTO v_svc
  FROM public.services
  WHERE id = p_service_id AND published = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected service is unavailable.';
  END IF;

  v_slot_count := GREATEST(1, LEAST(6, coalesce(p_slot_count, ceil(v_svc.estimated_minutes / 60.0)::SMALLINT)));

  -- 3. Validate studio hours & holidays
  SELECT * INTO v_settings FROM public.site_settings WHERE id = 'site';
  IF p_chair = 'bridal' THEN
    v_open_hour := coalesce(v_settings.bridal_open_hour, 4);
    v_close_hour := coalesce(v_settings.bridal_close_hour, 21);
  ELSE
    v_open_hour := coalesce(v_settings.salon_open_hour, 9);
    v_close_hour := coalesce(v_settings.salon_close_hour, 21);
  END IF;

  IF p_time < v_open_hour OR (p_time + v_slot_count) > v_close_hour THEN
    RAISE EXCEPTION 'Selected time is outside studio operating hours.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.holidays
    WHERE date = p_date AND published = TRUE AND chair_scope IN ('all', p_chair)
  ) THEN
    RAISE EXCEPTION 'Studio is closed on this date for a holiday.';
  END IF;

  -- Compute IST start epoch ms
  v_start_epoch_ms := (extract(epoch FROM ((p_date::TEXT || ' ' || lpad(p_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_start_epoch_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past.';
  END IF;

  -- 4. Validate blocked_slots for each consecutive hour
  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    IF EXISTS (
      SELECT 1 FROM public.blocked_slots
      WHERE date = p_date AND time = v_hr AND chair = p_chair
    ) THEN
      RAISE EXCEPTION 'One of the selected hours is blocked by the studio.';
    END IF;
    v_slot_keys := array_append(v_slot_keys, to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00');
  END LOOP;

  v_slot_key := v_slot_keys[1];
  v_booking_id := 'bk_' || to_char(p_date, 'YYYYMMDD') || '_' || lpad(p_time::TEXT, 2, '0') || '_' || substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 8);
  v_ref_code := 'BB-' || to_char(p_date, 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 4));
  v_pass_key := v_ref_code || '_' || v_phone;

  -- 5. Insert booking + booking_slots (UNIQUE(date, time, chair) prevents race conditions)
  INSERT INTO public.bookings (
    id, reference_code, pass_key, chair, date, time, slot_count,
    slot_key, slot_keys, estimated_minutes, start_epoch_ms,
    service_id, service_name, price_inr, price_label,
    customer_name, customer_phone, notes, status, source, payment_terms, expires_at
  ) VALUES (
    v_booking_id, v_ref_code, v_pass_key, p_chair, p_date, p_time, v_slot_count,
    v_slot_key, v_slot_keys, v_svc.estimated_minutes, v_start_epoch_ms,
    v_svc.id, v_svc.name, v_svc.price, v_svc.price_display,
    v_name, v_phone, left(btrim(coalesce(p_notes, '')), 400), 'held', 'online', 'pay_at_studio', v_expires_at
  );

  FOR v_hr IN p_time .. (p_time + v_slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
    VALUES (
      p_date,
      v_hr::SMALLINT,
      p_chair,
      to_char(p_date, 'YYYY-MM-DD') || '_' || p_chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      'held',
      v_booking_id,
      v_expires_at
    );
  END LOOP;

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
    'estimated_minutes', v_svc.estimated_minutes,
    'start_epoch_ms', v_start_epoch_ms,
    'service_id', v_svc.id,
    'service_name', v_svc.name,
    'price_label', v_svc.price_display,
    'customer_name', v_name,
    'customer_phone', v_phone,
    'notes', left(btrim(coalesce(p_notes, '')), 400),
    'status', 'held',
    'source', 'online',
    'payment_terms', 'pay_at_studio',
    'expires_at', v_expires_at
  );
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That time slot was just reserved by another guest. Please pick another hour.';
END;
$$;

-- Customer Pass Lookup RPC (requires BOTH reference + phone)
CREATE OR REPLACE FUNCTION public.lookup_booking_pass(
  p_reference TEXT,
  p_phone TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_phone TEXT := public.normalize_indian_phone(p_phone);
  v_row public.bookings%ROWTYPE;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'reference_code', v_row.reference_code,
    'pass_key', v_row.pass_key,
    'chair', v_row.chair,
    'date', to_char(v_row.date, 'YYYY-MM-DD'),
    'time', v_row.time,
    'slot_count', v_row.slot_count,
    'slot_key', v_row.slot_key,
    'slot_keys', v_row.slot_keys,
    'estimated_minutes', v_row.estimated_minutes,
    'start_epoch_ms', v_row.start_epoch_ms,
    'service_id', v_row.service_id,
    'service_name', v_row.service_name,
    'price_label', v_row.price_label,
    'customer_name', v_row.customer_name,
    'notes', v_row.notes,
    'status', v_row.status,
    'source', v_row.source,
    'payment_terms', v_row.payment_terms,
    'expires_at', v_row.expires_at,
    'updated_at', v_row.updated_at
  );
END;
$$;

-- Customer Pass Reschedule RPC (2-hour cutoff)
CREATE OR REPLACE FUNCTION public.reschedule_booking_pass(
  p_reference TEXT,
  p_phone TEXT,
  p_new_date DATE,
  p_new_time SMALLINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_phone TEXT := public.normalize_indian_phone(p_phone);
  v_row public.bookings%ROWTYPE;
  v_new_start_ms BIGINT;
  v_new_slot_keys TEXT[] := '{}';
  v_hr INTEGER;
  v_slot_status TEXT;
  v_new_expires TIMESTAMPTZ;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RAISE EXCEPTION 'Invalid booking reference or phone.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking pass not found.';
  END IF;

  IF v_row.status NOT IN ('held', 'confirmed') THEN
    RAISE EXCEPTION 'Only active bookings can be rescheduled.';
  END IF;

  IF v_row.start_epoch_ms - (extract(epoch FROM now()) * 1000)::BIGINT < 7200000 THEN
    RAISE EXCEPTION 'Online rescheduling closes 2 hours before the appointment.';
  END IF;

  -- Release expired holds inline
  DELETE FROM public.booking_slots
  WHERE status = 'held' AND expires_at IS NOT NULL AND expires_at <= now();

  v_new_start_ms := (extract(epoch FROM ((p_new_date::TEXT || ' ' || lpad(p_new_time::TEXT, 2, '0') || ':00:00+05:30')::TIMESTAMPTZ)) * 1000)::BIGINT;
  IF v_new_start_ms <= (extract(epoch FROM now()) * 1000)::BIGINT THEN
    RAISE EXCEPTION 'Cannot reschedule to a past time slot.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.holidays
    WHERE date = p_new_date AND published = TRUE AND chair_scope IN ('all', v_row.chair)
  ) THEN
    RAISE EXCEPTION 'Studio is closed on that date.';
  END IF;

  FOR v_hr IN p_new_time .. (p_new_time + v_row.slot_count - 1) LOOP
    IF EXISTS (
      SELECT 1 FROM public.blocked_slots
      WHERE date = p_new_date AND time = v_hr AND chair = v_row.chair
    ) THEN
      RAISE EXCEPTION 'Selected hour is blocked by the studio.';
    END IF;
    v_new_slot_keys := array_append(v_new_slot_keys, to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_row.chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00');
  END LOOP;

  DELETE FROM public.booking_slots WHERE booking_id = v_row.id;

  v_slot_status := CASE WHEN v_row.status = 'confirmed' THEN 'confirmed' ELSE 'held' END;
  v_new_expires := CASE WHEN v_slot_status = 'held' THEN now() + interval '3 hours' ELSE NULL END;

  FOR v_hr IN p_new_time .. (p_new_time + v_row.slot_count - 1) LOOP
    INSERT INTO public.booking_slots (date, time, chair, slot_key, status, booking_id, expires_at)
    VALUES (
      p_new_date,
      v_hr::SMALLINT,
      v_row.chair,
      to_char(p_new_date, 'YYYY-MM-DD') || '_' || v_row.chair || '_' || lpad(v_hr::TEXT, 2, '0') || '-00',
      v_slot_status,
      v_row.id,
      v_new_expires
    );
  END LOOP;

  UPDATE public.bookings
  SET date = p_new_date,
      time = p_new_time,
      slot_key = v_new_slot_keys[1],
      slot_keys = v_new_slot_keys,
      start_epoch_ms = v_new_start_ms,
      expires_at = v_new_expires
  WHERE id = v_row.id
  RETURNING * INTO v_row;

  RETURN public.lookup_booking_pass(v_ref, v_phone);
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Selected new slot is already taken.';
END;
$$;

-- Customer Pass Cancel RPC (2-hour cutoff)
CREATE OR REPLACE FUNCTION public.cancel_booking_pass(
  p_reference TEXT,
  p_phone TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_phone TEXT := public.normalize_indian_phone(p_phone);
  v_row public.bookings%ROWTYPE;
BEGIN
  IF v_ref = '' OR v_phone IS NULL THEN
    RAISE EXCEPTION 'Invalid booking reference or phone.';
  END IF;

  SELECT * INTO v_row
  FROM public.bookings
  WHERE reference_code = v_ref AND customer_phone = v_phone
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking pass not found.';
  END IF;

  IF v_row.start_epoch_ms - (extract(epoch FROM now()) * 1000)::BIGINT < 7200000 THEN
    RAISE EXCEPTION 'Online cancellation closes 2 hours before the appointment.';
  END IF;

  DELETE FROM public.booking_slots WHERE booking_id = v_row.id;
  UPDATE public.bookings
  SET status = 'cancelled', expires_at = NULL
  WHERE id = v_row.id;

  RETURN TRUE;
END;
$$;

-- Public Waitlist Submission RPC (so anon can submit without reading waitlist PII)
CREATE OR REPLACE FUNCTION public.create_waitlist_request(
  p_date DATE,
  p_chair TEXT,
  p_preferred_window TEXT,
  p_service_id TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT := public.normalize_indian_phone(p_customer_phone);
  v_svc RECORD;
  v_id UUID;
BEGIN
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a valid 10-digit Indian mobile number.';
  END IF;
  SELECT * INTO v_svc FROM public.services WHERE id = p_service_id AND published = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected service is unavailable.';
  END IF;

  INSERT INTO public.waitlist (
    date, chair, preferred_window, service_id, service_name, price_label,
    estimated_minutes, slot_count, customer_name, customer_phone, notes, status
  ) VALUES (
    p_date,
    CASE WHEN p_chair = 'bridal' THEN 'bridal' ELSE 'salon' END,
    coalesce(p_preferred_window, 'morning'),
    v_svc.id,
    v_svc.name,
    v_svc.price_display,
    v_svc.estimated_minutes,
    GREATEST(1, LEAST(6, ceil(v_svc.estimated_minutes / 60.0)::SMALLINT)),
    btrim(coalesce(p_customer_name, '')),
    v_phone,
    left(btrim(coalesce(p_notes, '')), 400),
    'waiting'
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ============================================================================
-- 8. REALTIME PUBLICATION (PUBLIC NON-PII TABLES ONLY)
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'services', 'categories', 'offers', 'gallery',
      'site_settings', 'holidays', 'blocked_slots', 'booking_slots'
    ]
    LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', tbl);
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END;
    END LOOP;
  END IF;
END $$;

-- ============================================================================
-- 9. STORAGE BUCKET FOR GALLERY IMAGES (PUBLIC READ, ADMIN WRITE)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS gallery_bucket_public_read ON storage.objects;
CREATE POLICY gallery_bucket_public_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS gallery_bucket_admin_write ON storage.objects;
CREATE POLICY gallery_bucket_admin_write ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'gallery' AND public.is_studio_admin())
  WITH CHECK (bucket_id = 'gallery' AND public.is_studio_admin());
