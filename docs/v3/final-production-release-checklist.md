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

## Isolated Cloud CI Supabase Verification (**PASS — Dec 24, 2026**)
- [x] Real full Supabase stack (`postgres:17.12.0.012`, `postgrest:v16.8`, `gotrue:v2.200.0`, `realtime:v2.194.4`, `storage-api:v1.112.34`) verified on free GitHub Actions Linux runner (Phase 2D run [`51524563980`](https://github.com/Adithya0805/Be-Blush-Ambur/actions/runs/51524563980), commit `44ed15c`)
- [x] Migrations `001`–`012` auto-applied cleanly without SQL shim; staging candidates `013`–`015` applied with `ON_ERROR_STOP=1` on PostgreSQL `17.12`
- [x] `16/16` real integration checks passed (`CI-01`–`CI-16`): GoTrue Auth, `42501` role rejections, Tamil UTF-8 + durable idempotency, Realtime `postgres_changes`, `api/book-slot.ts` V1/V2 (`400`/`409 CATALOGUE_CHANGED`), lost-response recovery, **cross-version recovery (`CI-14`: V1→V2, `CI-15`: V2→V1, `CI-16`: conflicting payload `409` & new V2 snapshot enforced `400`)**, atomic admin reschedule, and candidate `016` direct-write revocation
- [x] Local regression suite re-verified on `44ed15c`: `tsc --noEmit` exit `0`, unit tests `101 total / 95 pass / 0 fail / 6 skipped`, build `2.69s`, Playwright `23 passed / 15 viewport-scoped skipped / 0 failed` (`1.9m`)
- [x] Backup & recovery runbook ([`production-backup-recovery-runbook.md`](production-backup-recovery-runbook.md)) and ordered 8-step cutover plan ([`production-cutover-plan.md`](production-cutover-plan.md)) prepared
- [x] Sanitized evidence archived in [`docs/v3/ci-evidence/supabase-ci-report.json`](ci-evidence/supabase-ci-report.json) and [`docs/v3/phase-2d-cutover-report.md`](phase-2d-cutover-report.md)
- [x] Ephemeral CI stack torn down cleanly; zero client projects touched, zero paid resources created

## Remaining Production Release Gates (Require Explicit Approval)
- [ ] Execute approved production `pg_dump` backup + `gallery` Storage mirror + private scratch-DB restore rehearsal ([runbook](production-backup-recovery-runbook.md))
- [ ] Open and merge reviewed PR from `feat/beblush-v3-studio-os` to `main` (with flags disabled)
- [ ] Apply backward-compatible migrations `013`–`015` (leave `016` until legacy direct writers are confirmed retired)
- [ ] Sequentially enable one flag at a time (`VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH` → `ENABLE_BOOKING_RPC_V2` → `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE`) with smoke tests & rollback verification ([cutover plan](production-cutover-plan.md))
- [ ] Apply migration `016` only after confirming zero direct `public.services` write traffic
