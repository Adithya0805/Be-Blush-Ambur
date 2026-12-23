-- ============================================================================
-- STAGING CANDIDATE ONLY — DO NOT PLACE IN supabase/migrations/ UNTIL APPROVED
-- Migration candidate: 016_revoke_direct_services_writes.sql
-- Target: PostgreSQL 17 (Supabase hosted)
--
-- Purpose:
--   Make public.admin_publish_catalogue_changes the SOLE administrative write
--   authority for public.services by removing the legacy direct-write RLS
--   policy introduced in migration 002.
--
-- Apply ONLY after:
--   1. Candidate 013 is deployed and verified in staging.
--   2. Studio OS ServicesModule is switched to the atomic publishing RPC.
--   3. Legacy direct writers (publishAdminServicesCatalog / seedDefaultServicesToSupabase)
--      are retired or confirmed unused in production.
-- ============================================================================

DROP POLICY IF EXISTS services_admin_write ON public.services;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.services FROM anon, authenticated;

-- Emergency rollback (ONLY if atomic RPC must be bypassed temporarily):
--   GRANT INSERT, UPDATE, DELETE ON TABLE public.services TO authenticated;
--   CREATE POLICY services_admin_write ON public.services
--     FOR ALL TO authenticated
--     USING (public.is_studio_admin())
--     WITH CHECK (public.is_studio_admin());
