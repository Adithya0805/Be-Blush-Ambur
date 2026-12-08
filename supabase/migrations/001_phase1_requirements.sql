-- ============================================================================
-- BE BLUSH BEAUTY SALON & ACADEMY — PHASE 1 REQUIREMENTS COLLECTION SCHEMA
-- Target: Supabase PostgreSQL + Supabase Auth + Supabase Private Storage + RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tenants (Multi-tenant SaaS root table)
CREATE TABLE IF NOT EXISTS public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  official_name TEXT NOT NULL,
  public_display_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tenant membership & reviewer role mapping (links Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.tenant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('client_owner', 'internal_reviewer', 'super_admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);

-- 2. Client Submissions
CREATE TABLE IF NOT EXISTS public.client_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (
    status IN ('not_started', 'in_progress', 'submitted', 'under_review', 'clarification_required', 'approved')
  ),
  completion_percent INTEGER NOT NULL DEFAULT 0 CHECK (completion_percent BETWEEN 0 AND 100),
  client_additional_comments TEXT DEFAULT '',
  client_confirmed_accuracy BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Submission Sections (Tracks per-section status & pending flags)
CREATE TABLE IF NOT EXISTS public.submission_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  section_number SMALLINT NOT NULL CHECK (section_number BETWEEN 1 AND 12),
  section_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'complete')),
  pending_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, section_number)
);

-- 4. Business Profiles (Section 1)
CREATE TABLE IF NOT EXISTS public.business_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  official_name TEXT,
  public_display_name TEXT,
  owner_name TEXT,
  phone TEXT,
  whatsapp_number TEXT,
  email TEXT,
  full_address TEXT,
  city TEXT,
  district TEXT,
  state TEXT,
  pin_code TEXT,
  google_maps_link TEXT,
  instagram_url TEXT,
  facebook_url TEXT,
  website_url TEXT,
  branch_count INTEGER DEFAULT 1,
  opening_time TEXT,
  closing_time TEXT,
  weekly_holidays TEXT[] DEFAULT '{}',
  special_holiday_schedule TEXT,
  years_in_business TEXT,
  business_introduction TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Service Categories (Section 2)
CREATE TABLE IF NOT EXISTS public.service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  name_en TEXT NOT NULL,
  name_ta TEXT,
  parent_category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Services (Section 2)
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  main_category TEXT NOT NULL,
  subcategory TEXT,
  name_en TEXT NOT NULL,
  name_ta TEXT,
  description_en TEXT,
  description_ta TEXT,
  base_price_inr NUMERIC(10, 2),
  price_type TEXT NOT NULL DEFAULT 'fixed' CHECK (
    price_type IN ('fixed', 'starting_from', 'depends_on_consultation', 'depends_on_hair_length')
  ),
  minimum_price_inr NUMERIC(10, 2),
  final_price_after_consultation BOOLEAN NOT NULL DEFAULT FALSE,
  estimated_duration_min INTEGER,
  buffer_time_min INTEGER,
  required_skills TEXT,
  available_staff TEXT,
  gender_age_restrictions TEXT,
  advance_payment_required TEXT NOT NULL DEFAULT 'not_decided',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status TEXT NOT NULL DEFAULT 'unverified_prototype' CHECK (
    verification_status IN ('unverified_prototype', 'confirmed', 'new_by_owner')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Staff Profiles (Section 3)
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  contact_number TEXT,
  job_role TEXT,
  joining_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  pay_model_preference TEXT DEFAULT 'not_decided',
  leave_management_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Staff Skills (Section 3)
CREATE TABLE IF NOT EXISTS public.staff_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.staff_profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  qualification TEXT,
  can_perform_services TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Staff Schedules (Section 3)
CREATE TABLE IF NOT EXISTS public.staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.staff_profiles(id) ON DELETE CASCADE,
  working_days TEXT[] DEFAULT '{}',
  start_time TEXT,
  end_time TEXT,
  break_periods TEXT,
  weekly_holiday TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Booking Policies (Sections 4 & 5)
CREATE TABLE IF NOT EXISTS public.booking_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  booking_open_time TEXT,
  booking_close_time TEXT,
  earliest_booking_lead_time TEXT,
  max_advance_booking_days INTEGER,
  service_duration_rule TEXT,
  buffer_between_appointments_min INTEGER,
  min_gap_between_bookings_min INTEGER,
  walk_in_handling TEXT,
  max_simultaneous_appointments INTEGER,
  cancellation_deadline TEXT,
  rescheduling_deadline TEXT,
  no_show_policy TEXT,
  late_arrival_policy TEXT,
  deposit_requirement TEXT,
  special_bridal_rules TEXT,
  approval_requirement TEXT DEFAULT 'not_decided',
  auto_staff_priority TEXT DEFAULT 'not_decided',
  owner_defined_priority_notes TEXT,
  allow_specific_staff_exception TEXT DEFAULT 'not_decided',
  bridal_events_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Payment Preferences (Section 6 — NEVER stores secrets/PINs/credentials)
CREATE TABLE IF NOT EXISTS public.payment_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  preferred_gateway TEXT,
  bank_account_setup_status TEXT DEFAULT 'not_decided',
  upi_enabled TEXT DEFAULT 'not_decided',
  upi_notes TEXT,
  cash_payment_notes TEXT,
  card_payment_notes TEXT,
  payment_collection_mode TEXT DEFAULT 'not_decided',
  partial_payments_allowed TEXT DEFAULT 'not_decided',
  outstanding_balance_tracking TEXT DEFAULT 'not_decided',
  refund_policy TEXT,
  advance_payment_rules TEXT,
  receipt_preference TEXT,
  expense_categories TEXT,
  staff_commission_tracking TEXT DEFAULT 'not_decided',
  revenue_reports_needed TEXT,
  daily_closing_requirements TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. WhatsApp Preferences (Section 7 — NEVER stores access tokens/secrets)
CREATE TABLE IF NOT EXISTS public.whatsapp_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  whatsapp_business_number TEXT,
  current_whatsapp_type TEXT DEFAULT 'not_decided',
  meta_business_account_status TEXT DEFAULT 'not_decided',
  official_messaging_setup_status TEXT DEFAULT 'not_decided',
  preferences_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  preferred_reminder_timing TEXT,
  message_language_preference TEXT DEFAULT 'not_decided',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Academy Courses (Section 8)
CREATE TABLE IF NOT EXISTS public.academy_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  course_name TEXT NOT NULL,
  description TEXT,
  course_language TEXT,
  duration TEXT,
  course_fees_inr NUMERIC(10, 2),
  admission_fees_inr NUMERIC(10, 2),
  instalment_options TEXT,
  batch_size TEXT,
  schedule TEXT,
  trainer_name TEXT,
  theory_practical_hours TEXT,
  required_materials TEXT,
  certificate_available TEXT DEFAULT 'not_decided',
  eligibility TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified_prototype',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Academy Requirements (Section 8)
CREATE TABLE IF NOT EXISTS public.academy_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  prototype_courses_verified TEXT DEFAULT 'not_decided',
  student_features_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  student_portal_preference TEXT DEFAULT 'not_decided',
  additional_notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. CRM Requirements (Section 9)
CREATE TABLE IF NOT EXISTS public.crm_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  features_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  necessary_customer_fields TEXT,
  who_can_access_customer_data TEXT,
  workflow_discovery_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. Brand Assets (Section 10)
CREATE TABLE IF NOT EXISTS public.brand_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  brand_colors_preference TEXT,
  typography_preference TEXT,
  salon_intro_copy TEXT,
  testimonials_with_permission TEXT,
  social_links_summary TEXT,
  contact_and_hours_notes TEXT,
  google_maps_share_link TEXT,
  promotional_banners_notes TEXT,
  offers_and_seasonal_packages TEXT,
  language_presentation_order TEXT DEFAULT 'not_decided',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. Submission Files (Private Storage References)
CREATE TABLE IF NOT EXISTS public.submission_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  section_key TEXT NOT NULL,
  bucket_label TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  storage_path TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 18. Review Comments (INTERNAL TEAM ONLY — NEVER exposed to client_owner RLS)
CREATE TABLE IF NOT EXISTS public.review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  author_user_id UUID NOT NULL,
  author_label TEXT NOT NULL,
  section_key TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 19. Approval Records
CREATE TABLE IF NOT EXISTS public.approval_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.client_submissions(id) ON DELETE CASCADE,
  previous_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  actor_user_id UUID NOT NULL,
  actor_label TEXT NOT NULL,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_tenant_member(p_tenant_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_memberships
    WHERE tenant_id = p_tenant_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_internal_reviewer(p_tenant_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_memberships
    WHERE tenant_id = p_tenant_id
      AND user_id = auth.uid()
      AND role IN ('internal_reviewer', 'super_admin')
  );
$$;

-- Enable RLS across all 19 tables
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_records ENABLE ROW LEVEL SECURITY;

-- Tenant-scoped access for client_owner & internal_reviewer
CREATE POLICY "tenant_members_read_tenants" ON public.tenants
  FOR SELECT USING (public.is_tenant_member(id));

CREATE POLICY "tenant_members_rw_submissions" ON public.client_submissions
  FOR ALL USING (public.is_tenant_member(tenant_id))
  WITH CHECK (public.is_tenant_member(tenant_id));

-- Strictly isolate internal review comments to internal reviewers only
CREATE POLICY "internal_reviewers_only_comments" ON public.review_comments
  FOR ALL USING (public.is_internal_reviewer(tenant_id))
  WITH CHECK (public.is_internal_reviewer(tenant_id));

CREATE POLICY "internal_reviewers_write_approvals" ON public.approval_records
  FOR INSERT WITH CHECK (public.is_internal_reviewer(tenant_id));

CREATE POLICY "tenant_members_read_approvals" ON public.approval_records
  FOR SELECT USING (public.is_tenant_member(tenant_id));

-- Seed first pilot tenant: BE BLUSH Ambur
INSERT INTO public.tenants (slug, official_name, public_display_name)
VALUES ('be-blush-ambur', 'BE BLUSH BEAUTY SALON & ACADEMY', 'BE BLUSH')
ON CONFLICT (slug) DO NOTHING;

-- Private Storage Bucket (run via Supabase Storage API or SQL in dashboard)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES (
--   'submission-files',
--   'submission-files',
--   FALSE,
--   5242880,
--   ARRAY['image/jpeg','image/png','image/webp','application/pdf','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
-- ) ON CONFLICT (id) DO NOTHING;
