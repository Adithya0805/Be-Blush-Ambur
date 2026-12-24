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

## Remaining Production Release Gates (Require Explicit Approval & Hosted Staging)
- [ ] Provision isolated free **Supabase staging project** (PostgreSQL 17 parity, synthetic data only)
- [ ] Verify candidates `013`–`016` on **PostgreSQL 17** in staging (GoTrue Auth, PostgREST HTTP mapping, Realtime WebSockets, `/api/book-slot` V2)
- [ ] Complete production `pg_dump` backup + clean scratch-DB restore rehearsal
- [ ] Sequentially enable flags with rollback verification (`013` → publish → `014` → Booking V2 → `015` → reschedule → `016` direct-write revocation)
- [ ] Run production smoke-test checklist (EN/TA public menu, Express Booking, My Booking pass, Studio OS login, unauthorized role rejection)
- [ ] Open and merge reviewed PR from `feat/beblush-v3-studio-os` to `main`
