# BE BLUSH 3.0 — Studio OS Local Release Sign-Off

**Date**: December 24, 2026  
**Branch**: `feat/beblush-v3-studio-os`  
**Baseline commit**: `f7946f1`  
**Local Database Milestone**: **PASS** (19/19 scenarios + `013`–`016` staging candidate security suite)  
**Production Baseline**: `d107928` (untouched) | **`origin/main`**: `000ca03` (cleanly reconciled, untouched)

## Verified Final Concurrency & Durable Recovery Evidence (`local-pg-concurrency-report.json`)
Executed via `.\scripts\run-local-pg-concurrency.ps1 -RefreshRpcs` against isolated local `PostgreSQL 19.0` (`127.0.0.1:55432 / beblush_studio_test`, `UTF8`):

| Test | Scenario | Result | Verified Evidence |
|---|---|---|---|
| `TEST-06` | Concurrent service editing (`pg_blocking_pids` overlap proof) | **PASS** | `wins=1, conflicts=1, pidA=7416, pidB=6936, lockAAcquired=True, blockingObserved=True` |
| `TEST-07` | Concurrent duplicate ID creation | **PASS** | `wins=1, conflicts=1, dbCount=1` |
| `TEST-08` | Concurrent 350-record capacity enforcement | **PASS** | `wins=1, rejects=1, total=350` |
| `TEST-09` | Atomic publish rollback (`cc-rb-1-ok` → `cc-rb-2-bad`) | **PASS** | `exit=3, svcCount=0, idemCount=0` |
| `TEST-15` | Concurrent slot conflict protection | **PASS** | `wins=1, rejects=1, slotRows=1` |
| `TEST-16` | Concurrent publish vs Booking V2 | **PASS** | `publishExit=0, bookingOutcome=REJECTED` |
| `TEST-17` | Conflicting idempotency payload on fresh connection | **PASS** | Rejected (`Idempotency key conflict`) |
| `TEST-17B` | Same-key / same-payload booking recovery | **PASS** | `count=1, price=1200, identityMatch=True` |
| `TEST-18` | Durable publish idempotency (structural JSON equality) | **PASS** | `retryExit=0, idemRows=1, exactEqual=True, noExtraMutation=True` |

## Previously Verified Milestones
- **Staging Candidates `013`–`016` Local Security Verification** (`verify-staging-candidates-local.ps1`): **PASS** (direct admin `INSERT`/`UPDATE`/`DELETE` denied under `016` rollback, authorized atomic publish succeeded, unauthorized publish & reschedule rejected with `42501`, `SECURITY DEFINER` + `search_path=public, pg_temp` verified).
- **Single-Transaction Integration Suite** (`05_integration_and_concurrency_tests.sql`): **PASS** (`1, 2, 3, 4, 5, 10, 11, 12, 13, 14` + Tamil UTF-8 round-trip `e282b9312c383030` = `₹1,800`, `booking_count = 1`).
- **Application Checks**: `tsc --noEmit` PASS, unit tests `101 total / 95 pass / 0 fail / 6 skipped`, `vite build` PASS (`2.27s`), complete mocked Playwright regression suite `23 passed / 15 viewport-scoped skipped / 0 failed` (`1m41s`).

## Remaining Requirements Before Production Cutover
1. **Hosted Supabase Staging Project (PostgreSQL 17 Parity)**
   - Provision one isolated free Supabase staging project (synthetic data only; do not pause/delete client projects or touch production).
   - Verify GoTrue Auth JWT claims, PostgREST HTTP serialization & `409`/`403`/`400` status mapping, Realtime WebSocket updates on `services`/`categories`, and `/api/book-slot` with `ENABLE_BOOKING_RPC_V2=true`.
   - Confirm exact SQL DDL compatibility of `013`–`016` on **PostgreSQL 17** (local verification ran on PostgreSQL 19.0).
2. **Backup & Restore Rehearsal**
   - Capture full production `pg_dump` backup prior to any production migration.
   - Rehearse restoring the backup into a clean scratch database and verify row counts / constraints before applying `013`–`016`.
3. **Feature-Flag Transition Safety**
   - All production flags currently remain **`false`**: `ENABLE_BOOKING_RPC_V2`, `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH`, `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE`.
   - Roll out strictly one flag at a time (`013` → publish flag → `014` → Booking V2 flag → `015` → reschedule flag → `016` direct-write revocation only after confirming zero legacy writers).
   - Maintain instant flag-off rollback without dropping tables or losing historical booking snapshots.
4. **Final PR & Merge**
   - Open reviewed PR reconciling `feat/beblush-v3-studio-os` into `main` only after staging sign-off.
