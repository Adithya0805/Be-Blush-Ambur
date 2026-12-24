# BE BLUSH 3.0 — Studio OS Phase 2B.9 Completion Gate Report

## Baseline
- Branch: `feat/beblush-v3-studio-os`
- Starting commit: `10b275398f46161d6f060c123d17699742ea72b3`
- `origin/main`: `000ca03` (already reconciled cleanly; untouched)
- Production baseline: `d107928` (untouched)

## Completed Requirements
1. **Self-Contained Migration Candidate 013** ([013_catalogue_publish_rpc.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/013_catalogue_publish_rpc.sql))
   - Contains `public.catalogue_publish_requests`, index `idx_catalogue_publish_requests_expires`, RLS enabled, `REVOKE ALL FROM PUBLIC, anon, authenticated` on table, complete `CREATE OR REPLACE FUNCTION public.admin_publish_catalogue_changes(TEXT, JSONB)` body (using `U&'\20B9'` for encoding safety), and explicit `REVOKE`/`GRANT` execution grants. Zero placeholder comments; zero local-test shim dependencies.
   - Polished headers and hardened `jsonb_typeof` integer validation in [014_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql) (also `U&'\20B9'`) and [015_admin_reschedule_booking.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/015_admin_reschedule_booking.sql).
2. **Application Integration Behind Disabled-By-Default Release Gates**
   - [api/book-slot.ts](file:///d:/Be-Blush-Ambur-main/api/book-slot.ts): Added server-controlled `ENABLE_BOOKING_RPC_V2 === 'true'` flag (default `false`), strict `validateExpectedBookingSnapshots()`, V2 `requestHash` inclusion, `CATALOGUE_CHANGED` → HTTP `409` mapping, and **zero automatic fallback** to legacy `create_booking_request` on any V2 error or ambiguous failure.
   - [bookingService.ts](file:///d:/Be-Blush-Ambur-main/src/lib/bookingService.ts): Extended `CreateSlotHoldInput` with optional accepted snapshots (`expectedPriceInr`, `expectedDurationMinutes`, `expectedServices`) sent when present; added `isLiveAdminRescheduleEnabled()` (default `false`, `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE`) and `rescheduleAdminBookingAtomic()` (zero unsafe fallback).
   - [useBookingFlow.ts](file:///d:/Be-Blush-Ambur-main/src/hooks/useBookingFlow.ts): Populates exact accepted per-service snapshots on each new attempt and preserves them verbatim inside `unresolvedAttemptRef.current.payload` for idempotent recovery.
   - [cataloguePublishingService.ts](file:///d:/Be-Blush-Ambur-main/src/lib/cataloguePublishingService.ts): Wired `isLiveCataloguePublishingEnabled()` strictly behind `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH === 'true'` (default `false`).
3. **Local Staging Candidate Verification Harness**
   - [06_verify_staging_candidates.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/06_verify_staging_candidates.sql) + [verify-staging-candidates-local.ps1](file:///d:/Be-Blush-Ambur-main/scripts/verify-staging-candidates-local.ps1): Verifies actual `013`–`015` definitions, `SECURITY DEFINER`, `search_path=public, pg_temp`, privilege matrix, and tests `016` inside `BEGIN; ... ROLLBACK;` proving direct `INSERT`/`UPDATE`/`DELETE` on `public.services` fails while `admin_publish_catalogue_changes` succeeds.
4. **Deterministic Overlap & Exact Response Identity Evidence**
   - [run-local-pg-concurrency.ps1](file:///d:/Be-Blush-Ambur-main/scripts/run-local-pg-concurrency.ps1): Added temporary `public.cc_barrier` + `pg_stat_activity` `wait_event_type = 'Lock'` observer in `TEST-06` (`pidA`, `pidB`, `lockWaitsObserved`), exact losing `SQLSTATE`/message assertions in `TEST-07`/`08`/`09`/`15`, full JSON identity match in `TEST-17B`, and exact JSON equality in `TEST-18`. `-RefreshRpcs` now applies the actual `staging-candidates/013–015` files directly.
5. **Staging Environment Configuration (Zero Credentials)**
   - Created [.env.staging.example](file:///d:/Be-Blush-Ambur-main/.env.staging.example) with all flags defaulted to `false`.

## Verification Results
- `npm.cmd run lint` (`tsc --noEmit`): **PASS** (exit 0)
- `npm.cmd test` (`npx tsx --test src/lib/*.test.ts`): **101 tests | 95 pass | 0 fail | 6 skipped** (`7.56s`)
- `npm.cmd run build` (`vite build`): **PASS** (exit 0, `2.27s`)
- Complete mocked Playwright regression suite (`express-booking`, `phase1a`, `1b`, `1c`, `1d`, `2a`, `2b`): **PASS** (**`23 passed | 15 viewport-scoped skipped | 0 failed`**, `1m41s`, clean first-pass run)
- Local PostgreSQL 19.0 execution of staging candidates `013`–`016` (`.\scripts\verify-staging-candidates-local.ps1`): **PASS** (direct admin `INSERT`/`UPDATE`/`DELETE` rejected, authorized atomic publish succeeded, unauthorized publish & reschedule rejected, SQL transaction rolled back cleanly).
- Final `TEST-06`–`TEST-18` concurrency & recovery run (`.\scripts\run-local-pg-concurrency.ps1 -RefreshRpcs`, Dec 24, 2026): **PASS (9/9)** — `pidA=7416, pidB=6936, lockAAcquired=True, blockingObserved=True`, `TEST-17B identityMatch=True`, `TEST-18 exactEqual=True, noExtraMutation=True`. Evidence committed in [local-pg-concurrency-report.json](file:///d:/Be-Blush-Ambur-main/docs/v3/local-pg-concurrency-report.json) and summarized in [local-release-signoff.md](file:///d:/Be-Blush-Ambur-main/docs/v3/local-release-signoff.md).

## Remaining Local & Staging Manual Gates
1. Re-run actual staging candidate verification locally (`127.0.0.1:55432 / beblush_studio_test`):
   ```powershell
   Set-Location D:\Be-Blush-Ambur-main
   .\scripts\verify-staging-candidates-local.ps1
   .\scripts\run-local-pg-concurrency.ps1 -RefreshRpcs
   ```
2. Provision one free, isolated **Supabase staging project** (PostgreSQL 17 parity; zero impact on existing client projects or production) to verify GoTrue Auth, PostgREST HTTP serialization, Realtime WebSockets, and `/api/book-slot` V2 end-to-end.
3. Explicit release sign-off before enabling any production flag or merging to `main`.
