# Database Security Verification (Phase 2B.6)

| Control | Contract / File | Status |
|---|---|---|
| Admin-only catalogue publishing | `013_catalogue_publish_rpc.sql` | **PASS (verified locally PG 19.0)** — `auth.uid()` + `is_studio_admin()`, `REVOKE ALL FROM PUBLIC, anon` |
| Admin-only atomic rescheduling | `015_admin_reschedule_booking.sql` | **PASS (verified locally PG 19.0)** — `auth.uid()` + `is_studio_admin()`, non-admin denied (`42501`) |
| Service-role-only booking v2 RPC | `014_create_booking_request_v2.sql` | **PASS (verified locally PG 19.0)** — `anon`/`authenticated` denied, `service_role` allowed |
| Secure `search_path` | Candidates `013`, `014`, `015` | **PASS (verified locally PG 19.0)** — `SECURITY DEFINER`, `search_path=public, pg_temp` |
| No browser-exposed credentials | Frontend `src/` | Verified — zero service-role keys; zero local DB passwords committed |
| Direct `services_admin_write` RLS bypass | Candidate `016_revoke_direct_services_writes.sql` | **PASS (verified locally PG 19.0 in `ROLLBACK`)** — direct admin `INSERT`/`UPDATE`/`DELETE` denied while RPC publish succeeded |
| Local shim isolation | `01_supabase_shim.sql` | Local test DB only — never run against hosted Supabase |
