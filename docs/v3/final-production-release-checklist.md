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
- [x] Real full Supabase stack (`postgres:17.12.0.012`, `postgrest:v16.8`, `gotrue:v2.200.0`, `realtime:v2.194.4`, `storage-api:v1.112.34`) verified on free GitHub Actions Linux runner (run [`51523101967`](https://github.com/Adithya0805/Be-Blush-Ambur/actions/runs/51523101967), commit `d1d82f6`)
- [x] Migrations `001`–`012` auto-applied cleanly without SQL shim; staging candidates `013`–`015` applied with `ON_ERROR_STOP=1` on PostgreSQL `17.12`
- [x] `13/13` real integration checks passed (`CI-01`–`CI-13`): GoTrue Auth, `42501` role rejections, Tamil UTF-8 + durable idempotency, Realtime `postgres_changes` (`48 ms`), `api/book-slot.ts` V1 legacy + V2 `400`/`409 CATALOGUE_CHANGED` + lost-response recovery + flag rollback safety, atomic admin reschedule, and candidate `016` direct-write revocation
- [x] Sanitized evidence archived in [`docs/v3/ci-evidence/supabase-ci-report.json`](ci-evidence/supabase-ci-report.json) and [`docs/v3/phase-2c-supabase-ci-report.md`](phase-2c-supabase-ci-report.md)
- [x] Ephemeral CI stack torn down (`Stopped supabase local development setup.`); zero client projects touched, zero paid resources created

## Remaining Production Release Gates (Require Explicit Approval)
- [ ] Optional hosted Supabase staging smoke check (Supavisor/PgBouncer pooling, hosted SMTP/redirects, Vercel serverless env parity)
- [ ] Complete production `pg_dump` backup + clean scratch-DB restore rehearsal
- [ ] Sequentially enable flags with rollback verification (`013` → publish → `014` → Booking V2 → `015` → reschedule → `016` direct-write revocation)
- [ ] Run production smoke-test checklist (EN/TA public menu, Express Booking, My Booking pass, Studio OS login, unauthorized role rejection)
- [ ] Open and merge reviewed PR from `feat/beblush-v3-studio-os` to `main`
