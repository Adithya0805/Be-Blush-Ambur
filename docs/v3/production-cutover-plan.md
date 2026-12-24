# Production Cutover Plan — BE BLUSH Studio OS (v3 Phase 2D)

**Status:** Ready for human review & approval — **NO production steps have been executed.**  
**Feature branch:** `feat/beblush-v3-studio-os`  
**Protected `main` baseline:** `000ca037c6c92d03d66dd7bb5f77dfddc80e15fb`  
**Current live production baseline:** `d107928`  
**Feature flags (all `false` by default):**
- `ENABLE_BOOKING_RPC_V2` (server-side Vercel env var, default `false`)
- `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH` (build-time Vercel env var, default `false`)
- `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE` (build-time Vercel env var, default `false`)

---

## Ordered Production Cutover Sequence

### Step 1 — Production Backup & Restoration Rehearsal
1. Follow [`production-backup-recovery-runbook.md`](production-backup-recovery-runbook.md) in full.
2. Verify `pg_dump` archive TOC, SHA-256 checksums, separate `gallery` Storage object mirror, and clean scratch-DB restore with exact row counts and intact UTF-8 (`₹` / Tamil).
3. Record backup location (private encrypted storage only — **never** GitHub) and operator sign-off.
4. **Stop gate:** Do not proceed until restore rehearsal is verified PASS.

### Step 2 — Reviewed Pull Request
1. Open a PR from `feat/beblush-v3-studio-os` → `main`.
2. Review diffs across:
   - `api/book-slot.ts` (cross-version idempotency recovery + V2 snapshot enforcement)
   - `docs/v3/sql/staging-candidates/013_catalogue_publish_rpc.sql`
   - `docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql`
   - `docs/v3/sql/staging-candidates/015_admin_reschedule_booking.sql`
   - `docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql`
   - `src/lib/cataloguePublishingService.ts`, `src/lib/bookingService.ts`, `src/hooks/useBookingFlow.ts`
3. Confirm CI passes (TypeScript lint, unit tests, Vite build, mocked Playwright suite, isolated Supabase PG 17 integration suite `CI-01`–`CI-16`).
4. Confirm all 3 feature flags remain unset / `false` in Vercel Production env vars.

### Step 3 — Apply Backward-Compatible Migrations `013`–`015` (Do NOT apply `016` yet!)
Copy **only** approved candidates `013`, `014`, and `015` into the deployment pipeline or run them in strict dependency order with `ON_ERROR_STOP=1` during a low-traffic window:

1. `013_catalogue_publish_rpc.sql`
   - Adds `public.catalogue_publish_requests` (RLS enabled, `REVOKE` from `anon`/`authenticated`) and `public.admin_publish_catalogue_changes(...)`.
   - Leaves existing `services` table policies untouched during this step.
2. `014_create_booking_request_v2.sql`
   - Adds backward-compatible `contract_version TEXT NOT NULL DEFAULT 'v1'` and `base_request_hash TEXT` to `public.booking_idempotency`.
   - Installs 15-arg `public.create_booking_request_v2(...)` (`service_role` only, `FOR SHARE` lock ordering, per-service snapshots, cross-version idempotency check inside advisory lock).
   - Leaves legacy `public.create_booking_request` completely intact.
3. `015_admin_reschedule_booking.sql`
   - Installs `public.admin_reschedule_booking(...)` (`is_studio_admin()` check, canonical `bookings -> booking_slots` lock ordering, preserves historical `slot_count`/`price_inr`/`estimated_minutes`).

**Post-migration check (still before enabling flags):**
- Verify `pg_proc` signatures and `REVOKE`/`GRANT` matrix (`create_booking_request_v2` → `service_role` only; `admin_publish_catalogue_changes` & `admin_reschedule_booking` → `authenticated` with internal `is_studio_admin()` check).
- Confirm existing live site booking & menu browsing work normally with zero errors.

### Step 4 — Merge `main` & Deploy Production Build With New Flags Disabled
1. Merge the approved PR into `main`.
2. Confirm Vercel deploys production with:
   - `ENABLE_BOOKING_RPC_V2=false` (or unset)
   - `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH=false` (or unset)
   - `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE=false` (or unset)
3. Verify the deployed frontend still uses the legacy read/booking paths while `/api/book-slot` checks `booking_idempotency` cleanly.
4. Keep `016` unapplied until all legacy clients/writers are confirmed retired.

### Step 5 — Controlled One-Flag-at-a-Time Activation
Activate **one flag at a time**, pausing to verify logs and smoke tests between each step:

1. **Catalogue Publishing:** Set `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH=true`, redeploy, test creating/updating a draft hidden service, verify Tamil UTF-8, verify Realtime refresh on public menu, then discard/unpublish the test record.
2. **Booking Request V2:** Set `ENABLE_BOOKING_RPC_V2=true` in Vercel Production env vars **and trigger a new Vercel production deployment** (Vercel serverless functions do not pick up changed env vars until redeployed!), then test:
   - Fresh booking with valid snapshot succeeds (`200`).
   - Stale snapshot returns `409 CATALOGUE_CHANGED`.
   - Missing snapshot for new booking returns `400`.
   - Lost-response retry recovers exact original booking ID & price.
   - Pre-activation V1 idempotency key (created with or without snapshots while flag was off) recovers original V1 booking cleanly.
3. **Atomic Admin Rescheduling:** Set `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE=true`, redeploy, reschedule a synthetic test booking, confirm failed out-of-hours move preserves original slot, then cancel the test booking.

### Step 6 — Production Smoke Tests
Run checklist after each activation and after final cutover:
- [ ] English & Tamil public service menu loads live (no fallback cache labeled as live).
- [ ] Express Booking end-to-end (Salon + Bridal chair rules, consecutive slot count).
- [ ] My Booking pass lookup, reschedule, and cancellation flow.
- [ ] Studio OS login as authorized admin; verify non-admin and anonymous callers receive `42501` on admin RPCs.
- [ ] Unauthorized direct call to `create_booking_request_v2` rejected with `42501`.
- [ ] Monitor Vercel function logs and Supabase Postgres logs for `409`, `42501`, `503`, `40P01` (deadlock), or timeout spikes for at least 24 hours.

### Step 7 — Apply Migration `016` Only After Confirming Legacy Direct Writers Are Retired
1. Audit Vercel deployment traffic, browser bundles, and Supabase logs to confirm **zero** remaining clients invoke direct `INSERT`/`UPDATE`/`DELETE` on `public.services` (legacy `publishAdminServicesCatalog` must have zero active traffic).
2. Apply `016_revoke_direct_services_writes.sql` with `ON_ERROR_STOP=1`:
   - Drops `services_admin_write` policy.
   - Revokes `INSERT`, `UPDATE`, `DELETE` on `public.services` from `anon` and `authenticated`.
3. Verify immediately:
   - Direct admin `UPDATE public.services` fails with `42501`.
   - Authorized `admin_publish_catalogue_changes` RPC succeeds.
   - Public `SELECT` of `published = true` services still succeeds.

### Step 8 — Rollback Verification & Emergency Procedure
Each feature can be rolled back independently without dropping tables or losing historical bookings:

| Layer | Rollback Action | Data Safety Guarantee |
| --- | --- | --- |
| Booking V2 | Set `ENABLE_BOOKING_RPC_V2=false` & redeploy | Already-committed V2 bookings recover cleanly via `contract_version='v2'` + `base_request_hash`/`request_hash` (verified in `CI-15`). |
| Catalogue Publishing | Set `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH=false` & redeploy | Already-published services stay consistent; draft edits remain protected. |
| Admin Rescheduling | Set `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE=false` & redeploy | Historical bookings and slot counts remain intact. |
| Migration `016` | Re-create `services_admin_write` policy & re-grant DML to `authenticated` (only if emergency rollback to legacy writer is approved) | No data loss; RLS remains enabled. |
| Schema `013`–`015` | Additive only; leave in place or restore from verified Step 1 `pg_dump` backup for catastrophic rollback | Existing `001`–`012` schema and bookings are untouched. |

---

## Remaining Managed Supabase & Vercel Environment Differences

Items verified in local PG `19.0` (19/19 PASS) and isolated CI Supabase PG `17.12` (17/17 target) that still differ slightly from hosted production:

1. **Supavisor / PgBouncer transaction pooling:** Hosted Supabase pooler (port `6543`) differs from direct connections (`5432`/CI `54322`). Ensure `pg_advisory_xact_lock` (transaction-scoped, already used everywhere) is used — never session-scoped advisory locks.
2. **Hosted GoTrue SMTP & Auth redirect URLs:** Production uses real email delivery, rate limits, and HTTPS redirect allowlists.
3. **Hosted Realtime TLS & tenant quotas:** Production WebSockets traverse hosted TLS/edge routing and plan connection quotas.
4. **Vercel Serverless cold starts & distributed env:** Confirm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server-only, never `VITE_`), and `ENABLE_BOOKING_RPC_V2` exist strictly in Vercel Production env settings, and verify `x-vercel-forwarded-for` rate limiting behavior.
5. **Migration `001`–`012` drift check:** Verify production `supabase_migrations.schema_migrations` matches repo `001`–`012` before running `013`–`015`.
