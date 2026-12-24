# BE BLUSH 3.0 — Studio OS Phase 2B.8 Release Candidate Report

## Baseline & Branch Reconciliation
- Starting commit: `5f807a8794a9be18ff45a12a4efa8156597d4ef2`
- `origin/main` (`000ca03`) was inspected: `git diff $(git merge-base origin/main HEAD) origin/main --stat` was **empty** (pure PR #2 merge commit of `6378c4c`).
- Safely merged `origin/main` into `feat/beblush-v3-studio-os` with no force-push and zero changes to `main`.

## Release Candidate Hardening Completed
1. **Fixed TEST-09 Ordering**: Renamed rollback fixtures to `cc-rb-1-ok` (runs FIRST) and `cc-rb-2-bad` (fails SECOND with `price = -10`), asserting `Numeric bounds violated|22023`, `svcCount = 0`, and `idemCount = 0`.
2. **Added TEST-17 (Durable Cross-Connection Idempotency Conflict)**: Verifies fresh connection with reused idempotency key and different payload hash fails with `Idempotency key conflict`.
3. **Production Migration Candidates**: Documented ordered candidates `013`–`016`, legacy write-path impact, RLS/grant matrix, and rollback plan in [production-migration-candidates.md](file:///d:/Be-Blush-Ambur-main/docs/v3/production-migration-candidates.md).

## Verification Status Distinction
- **Complete Mocked Playwright Suite on Reconciled Branch**: **PASS** (`23 passed | 15 viewport-scoped skipped | 0 failed`, `1m50s` — `express-booking`, `phase1a`, `1b`, `1c`, `1d`, `2a`, `2b`).
- **Previously Executed & Reported PASS (Real PostgreSQL 19.0)**: Scenarios `1, 2, 3, 4, 5, 10, 11, 12, 13, 14` (single-tx smoke) and `6, 7, 8, 9, 15, 16` (multi-connection concurrency).
- **Updated & Ready to Re-Run Locally**: `$TargetVerified` cleanup guard, `-RefreshRpcs` switch (does not rerun `001`–`012`), fixed `TEST-09` ordering (`cc-rb-1-ok` → `cc-rb-2-bad`), dynamic winner discovery in `TEST-17` / `TEST-17B`, and cross-transaction publish recovery `TEST-18` (using saved `$EditWinSql`) in [run-local-pg-concurrency.ps1](file:///d:/Be-Blush-Ambur-main/scripts/run-local-pg-concurrency.ps1).
- **Source-Reviewed Controls**: `FOR SHARE` locking in `03_create_booking_request_v2.sql`, canonical lock ordering & unclamped `slot_count` in `04_admin_reschedule_booking.sql`, `services_admin_write` revocation plan.
- **Hosted Supabase Blockers (Not Covered by Native PG 19)**: Isolated Supabase staging run on PostgreSQL 17 covering GoTrue Auth, PostgREST HTTP serialization, and Realtime WebSockets.

## Live Safety
- `main` (`000ca03`) and production baseline (`d107928`) remain untouched.
- Live catalogue publishing and admin rescheduling remain disabled.
