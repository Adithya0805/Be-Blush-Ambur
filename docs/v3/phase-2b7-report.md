# BE BLUSH 3.0 — Studio OS Phase 2B.7 Report

## Verified Baseline & Local PostgreSQL State
- Branch: `feat/beblush-v3-studio-os` (starting commit `3e8ab41`)
- Local test DB: `PostgreSQL 19.0` at `127.0.0.1:55432`, database `beblush_studio_test`, encoding `UTF8`.
- Migrations `001`–`012` + local RPC definitions successfully applied by user.

## Executed Single-Connection Smoke Tests (Verified with `ROLLBACK`)
- **Passed scenarios**: `1, 2, 3, 4, 5, 10, 11, 12, 13, 14` + Tamil UTF-8 round-trip.
- **Verified booking recovery evidence**:
  - Original and recovered booking IDs identical (`booking_count = 1`).
  - Stored historical `price_inr = 1800` vs updated catalogue `price = 2500`.
  - Original and recovered UTF-8 bytes: `e282b9312c383030` (`₹1,800`).
  - Atomic reschedule and out-of-hours failure preservation passed.
- **Distinction**: These were single-transaction smoke tests; multi-connection & cross-commit verification runs via `scripts/run-local-pg-concurrency.ps1`.

## Phase 2B.7 Changes Delivered
1. **Consolidated Canonical SQL Suite** ([05_integration_and_concurrency_tests.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/05_integration_and_concurrency_tests.sql)): Merged the user's clean UTF-8 diagnostic fixes (`host(inet_server_addr())`, `UTF8` check, `BEGIN; ... ROLLBACK;`, `IS DISTINCT FROM`, exact `SQLERRM` validation, numeric historical price + `U&'\20B91,800'` byte check).
2. **RPC Edge-Case Hardening**:
   - [04_admin_reschedule_booking.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/04_admin_reschedule_booking.sql): Removed `LEAST(6, ...)` clamping on historical `slot_count` so legacy appointments preserve their exact duration.
   - [03_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/03_create_booking_request_v2.sql): Verified every accepted snapshot ID belongs strictly to `v_unique_ids` (requested services).
3. **Runners**:
   - [run-local-pg-integration.ps1](file:///d:/Be-Blush-Ambur-main/scripts/run-local-pg-integration.ps1): Added `-SkipMigrations` switch for re-running against an already-initialized database.
   - [run-local-pg-concurrency.ps1](file:///d:/Be-Blush-Ambur-main/scripts/run-local-pg-concurrency.ps1): Multi-connection PostgreSQL concurrency runner for **TEST 06, 07, 08, 09, 15, 16** with secure interactive password prompt, strict target verification, `lock_timeout`/`statement_timeout`, automatic fixture cleanup, and JSON report output.

## Pending Execution (Requires User Secure Terminal Prompt)
Run in PowerShell to execute multi-connection scenarios `06, 07, 08, 09, 15, 16`:
```powershell
Set-Location D:\Be-Blush-Ambur-main
.\scripts\run-local-pg-concurrency.ps1
```
(Re-apply updated `03_create_booking_request_v2.sql` and `04_admin_reschedule_booking.sql` if desired via `.\scripts\run-local-pg-integration.ps1`.)

## Live Safety
- `main` (`000ca03`) and production baseline (`d107928`) untouched.
- Live catalogue publishing and admin rescheduling remain disabled.
