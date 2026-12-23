# Phase 2B.3 Security Verification

| Control | Status | Evidence |
|---|---|---|
| Admin-only publishing RPC | Verified (proposal) | `auth.uid() IS NULL` + `public.is_studio_admin()` in `admin_publish_catalogue_changes.proposal.sql` |
| Anonymous & unauthorized rejection | Verified (proposal + unit) | `REVOKE ALL FROM PUBLIC, anon`; `42501` mapped to `unauthorized` |
| Live publishing disabled by default | Verified | `isLiveCataloguePublishingEnabled()` returns `false` |
| No legacy fallback in ServicesModule | Verified (unit) | Test confirms zero references to `publishAdminServicesCatalog` / `seedDefaultServicesToSupabase` |
| No browser-exposed service-role key | Verified (unit) | Existing `migration007.test.ts` checks `src/` contains zero `SUPABASE_SERVICE_ROLE_KEY` |
| Session isolation & stale async protection | Verified (unit) | `useCatalogueDraftWorkspace` checks `ticket` and `getAdminCacheSessionEpoch()` |
| No unpublished drafts in public cache | Verified | `writeCachedAllServices()` filters to `published === true` |
| No destructive catalogue deletion | Verified (proposal + unit) | `kind` restricted to `create`/`update`/`unpublish`; zero `DELETE FROM public.services` |
| Historical booking protection | Verified (unit) | `ON DELETE RESTRICT` + snapshot columns verified in `002_salon_booking_schema.sql` |
| Customer PII protections preserved | Verified | No PII stored in Express Booking web storage; Phase 2A CRM tests pass |
| No production schema modifications | Verified | Proposals stored under `docs/v3/sql/`; `supabase/migrations/` untouched |
| Direct table-write RLS bypass | Documented blocker | `services_admin_write` in migration `002` must be revoked in companion migration for sole-write-authority guarantee |
