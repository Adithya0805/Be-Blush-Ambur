# Database Security Verification (Phase 2B.6)

| Control | Contract / File | Status |
|---|---|---|
| Admin-only catalogue publishing | `admin_publish_catalogue_changes.proposal.sql` | Verified in source (`auth.uid()` + `is_studio_admin()`, `REVOKE ALL FROM PUBLIC, anon`) |
| Admin-only atomic rescheduling | `04_admin_reschedule_booking.sql` | Verified in source (`auth.uid()` + `is_studio_admin()`, `REVOKE ALL FROM PUBLIC, anon`) |
| Service-role-only booking v2 RPC | `03_create_booking_request_v2.sql` | Verified in source (`REVOKE ALL FROM PUBLIC, anon, authenticated; GRANT EXECUTE TO service_role`) |
| Secure `search_path` | All 3 contracts | `SET search_path = public, pg_temp` |
| No browser-exposed credentials | Frontend `src/` | Zero service-role keys; zero local DB passwords committed |
| Direct `services_admin_write` RLS bypass | Migration `002` | Open release blocker — must be removed in companion migration when deploying RPC |
| Local shim isolation | `01_supabase_shim.sql` | Local test DB only — never run against hosted Supabase |
