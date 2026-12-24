# Final Production Release Acceptance Checklist

## Local Engineering & Database Verification (**ALL PASS — Signed Off Dec 24, 2026**)
- [x] TypeScript lint (`tsc --noEmit`) passing (exit 0)
- [x] Unit test suite passing (`101 total / 95 pass / 0 fail / 6 skipped`)
- [x] Production Vite build passing (`2.27s`, lazy boundaries preserved)
- [x] Full mocked Playwright regression suite passing (`23 passed / 15 viewport-scoped skipped / 0 failed`, `1m41s`)
- [x] Staging migration candidates `013`–`016` self-contained, zero shim dependencies
- [x] Local PostgreSQL 19.0 security verification of candidates `013`–`016` passing (`ROLLBACK` clean; direct admin writes denied under `016`, RPC publish succeeded)
- [x] Final 19/19 real PostgreSQL 19.0 integration, `pg_blocking_pids()` overlap (`pidA=7416`, `pidB=6936`, `lockAAcquired=True`, `blockingObserved=True`), identity-match (`TEST-17B`), and structural JSON equality (`TEST-18`, `exactEqual=True`, `noExtraMutation=True`) checks passing
- [x] `origin/main` (`000ca03`) cleanly merged into `feat/beblush-v3-studio-os`
- [x] All production feature flags default to `false` (`ENABLE_BOOKING_RPC_V2`, `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH`, `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE`)

## Isolated Cloud CI Supabase Verification (**PASS — FROZEN Dec 24, 2026**)
- [x] Real full Supabase stack (`postgres:17.12.0.012`, `postgrest:v16.8`, `gotrue:v2.200.0`, `realtime:v2.194.4`, `storage-api:v1.112.34`) verified on free GitHub Actions Linux runner (Final run [`51525991547`](https://github.com/Adithya0805/Be-Blush-Ambur/actions/runs/51525991547), commit `38286f1`)
- [x] Migrations `001`–`012` auto-applied cleanly without SQL shim; staging candidates `013`–`015` applied with `ON_ERROR_STOP=1` on PostgreSQL `17.12`
- [x] `17/17` real integration checks passed (`CI-01`–`CI-17`): GoTrue Auth, `42501` role rejections, Tamil UTF-8 + durable idempotency, Realtime `postgres_changes`, `api/book-slot.ts` V1/V2 (`400`/`409 CATALOGUE_CHANGED`), lost-response recovery, **cross-version recovery (`CI-14`: V1→V2, `CI-15`: V2→V1, `CI-16`: conflicting payload `409` & new V2 snapshot enforced `400`, `CI-17`: new V1 booking with snapshots stores `baseRequestHash` & recovers cleanly under V1 and V2 with `bookingCount=1`)**, atomic admin reschedule, and candidate `016` direct-write revocation
- [x] Local regression suite verified: `tsc --noEmit` exit `0` (`8570e5f`), unit tests `101 total / 95 pass / 0 fail / 6 skipped` (`8570e5f`), build `2.22s` (`8570e5f`), Playwright `23 passed / 15 viewport-scoped skipped / 0 failed` (`44ed15c`)
- [x] Hardened backup & recovery runbook ([`production-backup-recovery-runbook.md`](production-backup-recovery-runbook.md)) and ordered 8-step cutover plan ([`production-cutover-plan.md`](production-cutover-plan.md)) prepared (exit-code checks, encrypted storage, `auth`/roles/grants/policies scope, scratch prerequisite setup, repeatable-read snapshot counts, Vercel redeploy after env changes)
- [x] Sanitized evidence archived in [`docs/v3/ci-evidence/supabase-ci-report.json`](ci-evidence/supabase-ci-report.json) and [`docs/v3/phase-2d-cutover-report.md`](phase-2d-cutover-report.md)
- [x] Ephemeral CI stack torn down cleanly; zero client projects touched, zero paid resources created

## Remaining Production Release Gates (Require Explicit Approval)
- [ ] Execute approved production `pg_dump` backup + `gallery` Storage mirror + private scratch-DB restore rehearsal ([runbook](production-backup-recovery-runbook.md))
- [ ] Open and merge reviewed PR from `feat/beblush-v3-studio-os` to `main` (with flags disabled)
- [ ] Apply backward-compatible migrations `013`–`015` (leave `016` until legacy direct writers are confirmed retired)
- [ ] Sequentially enable one flag at a time (`VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH` → `ENABLE_BOOKING_RPC_V2` → `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE`) with smoke tests & rollback verification ([cutover plan](production-cutover-plan.md))
- [ ] Apply migration `016` only after confirming zero direct `public.services` write traffic
