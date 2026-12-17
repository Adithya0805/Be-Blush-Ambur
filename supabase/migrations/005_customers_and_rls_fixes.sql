-- ============================================================================
-- BE BLUSH AMBUR — MIGRATION 005: CUSTOMERS TABLE, BACKFILL, & BOOKING LINK
-- Do not edit earlier migrations; apply this on top of 001-004.
-- ============================================================================

-- 1. Create customers table (one row per normalized 10-digit phone number)
CREATE TABLE IF NOT EXISTS public.customers (
  phone TEXT PRIMARY KEY CHECK (phone ~ '^[6-9][0-9]{9}$'),
  name TEXT NOT NULL,
  vip BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_chair TEXT NOT NULL DEFAULT 'salon' CHECK (preferred_chair IN ('salon', 'bridal')),
  tags TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_customers_updated_at ON public.customers;
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS customers_admin_only ON public.customers;
CREATE POLICY customers_admin_only ON public.customers
  FOR ALL TO authenticated
  USING (public.is_studio_admin())
  WITH CHECK (public.is_studio_admin());

-- 2. Link bookings -> customers(phone)
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS customer_id TEXT REFERENCES public.customers(phone) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON public.bookings (customer_id);

-- 3. Backfill customers from existing bookings
INSERT INTO public.customers (phone, name, preferred_chair, created_at, updated_at)
SELECT DISTINCT ON (customer_phone)
  customer_phone,
  customer_name,
  chair,
  created_at,
  updated_at
FROM public.bookings
WHERE customer_phone ~ '^[6-9][0-9]{9}$'
ORDER BY customer_phone, created_at DESC
ON CONFLICT (phone) DO NOTHING;

UPDATE public.bookings b
SET customer_id = b.customer_phone
WHERE b.customer_id IS NULL
  AND EXISTS (SELECT 1 FROM public.customers c WHERE c.phone = b.customer_phone);

-- 4. Trigger to auto-create/link customer on ANY booking insert (online or walk-in)
CREATE OR REPLACE FUNCTION public.sync_booking_customer_link()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone TEXT;
BEGIN
  v_phone := public.normalize_indian_phone(NEW.customer_phone);
  IF v_phone IS NOT NULL THEN
    INSERT INTO public.customers (phone, name, preferred_chair)
    VALUES (v_phone, btrim(coalesce(NEW.customer_name, 'Guest')), NEW.chair)
    ON CONFLICT (phone) DO UPDATE
      SET name = EXCLUDED.name,
          updated_at = now();
    NEW.customer_id := v_phone;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_sync_customer ON public.bookings;
CREATE TRIGGER trg_bookings_sync_customer
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.sync_booking_customer_link();

-- 5. Ensure public non-PII tables are in supabase_realtime publication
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
