# Production SQL Migration Candidates & Rollout Plan

> **DO NOT EXECUTE AGAINST PRODUCTION WITHOUT EXPLICIT APPROVAL & STAGING SIGN-OFF.**

## Ordered Migration Candidates
1. **`013_catalogue_publish_rpc.sql`** (from [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql) + [02_catalogue_publish_contracts.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/02_catalogue_publish_contracts.sql))
   - Creates `public.catalogue_publish_requests` (RLS enabled, no direct client policies).
   - Creates `public.admin_publish_catalogue_changes(TEXT, JSONB)` (`SECURITY DEFINER`, `SET search_path = public, pg_temp`).
   - Grants: `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`
2. **`014_create_booking_request_v2.sql`** (from [03_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/03_create_booking_request_v2.sql))
   - Backward-compatible: preserves existing `create_booking_request` during canary rollout.
   - Grants: `REVOKE ALL FROM PUBLIC, anon, authenticated; GRANT EXECUTE TO service_role;`
3. **`015_admin_reschedule_booking.sql`** (from [04_admin_reschedule_booking.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/04_admin_reschedule_booking.sql))
   - Grants: `REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated;`
4. **`016_revoke_direct_services_writes.sql`** (companion hardening — apply ONLY after `013` is active and UI switches to RPC)
   - `DROP POLICY IF EXISTS services_admin_write ON public.services;`
   - `REVOKE INSERT, UPDATE, DELETE ON TABLE public.services FROM anon, authenticated;`

## Legacy Write-Path Audit
- `publishAdminServicesCatalog` and `seedDefaultServicesToSupabase` in `src/lib/servicesCatalog.ts` issue direct `INSERT`/`UPDATE`/`DELETE` calls to `public.services`.
- They are **NOT** used by `ServicesModule`, and will be denied automatically once migration `016` removes `services_admin_write`.
- Express Booking (`api/book-slot.ts`) continues calling `create_booking_request` until switched to `create_booking_request_v2`.

## Grants & RLS Matrix
| Object | `anon` | `authenticated` (non-admin) | `authenticated` (admin) | `service_role` |
|---|---|---|---|---|
| `public.services` | SELECT published | SELECT published | SELECT all (direct writes revoked in `016`) | ALL |
| `admin_publish_catalogue_changes` | DENY | DENY (`42501`) | EXECUTE | DENY |
| `admin_reschedule_booking` | DENY | DENY (`42501`) | EXECUTE | DENY |
| `create_booking_request_v2` | DENY | DENY | DENY | EXECUTE |
| `catalogue_publish_requests` | DENY | DENY | DENY | ALL |

## Rollback Strategy
- Keep `isLiveCataloguePublishingEnabled() === false` until staging passes.
- Restore `services_admin_write` policy ONLY if emergency rollback of `016` is required.
- Retain `create_booking_request` until 100% client traffic runs on v2.
