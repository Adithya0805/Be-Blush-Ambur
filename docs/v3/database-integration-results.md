# Database Integration Results (Phase 2B.7 — Verified on Real PostgreSQL 19.0)

- **Server**: `PostgreSQL 19.0` at `127.0.0.1:55432`, database `beblush_studio_test`, encoding `UTF8`
- **All migrations `001`–`012` + local RPC contracts applied cleanly**
- **Live safety**: Production Supabase (`d107928`) and `main` (`000ca03`) were never contacted or modified.

## Executed Scenario Matrix (19/19 PASS)

| # | Scenario | Mode | Result | Evidence |
|---|---|---|---|---|
| 1 | Authorized administrator publication | Single-tx smoke (`ROLLBACK`) | **PASS** | `affected_count=1`, Tamil UTF-8 persisted |
| 2 | Anonymous publication rejection | Single-tx smoke (`ROLLBACK`) | **PASS** | `insufficient_privilege` |
| 3 | Unauthorized authenticated-user rejection | Single-tx smoke (`ROLLBACK`) | **PASS** | `SQLSTATE 42501` |
| 4 | Invalid JSON / prohibited `delete` rejection | Single-tx smoke (`ROLLBACK`) | **PASS** | `SQLSTATE 22023` |
| 5 | Stale microsecond revision rejection | Single-tx smoke (`ROLLBACK`) | **PASS** | `SQLSTATE 40001` |
| 6 | Concurrent edits to the same service (`pg_blocking_pids` proof) | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `wins=1, conflicts=1, pidA=7416, pidB=6936, lockAAcquired=True, blockingObserved=True` |
| 7 | Concurrent duplicate service ID creation | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `wins=1, conflicts=1, dbCount=1` |
| 8 | Concurrent 350-record capacity limit | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `wins=1, rejects=1, total=350` |
| 9 | Atomic multi-service publish rollback (`cc-rb-1-ok` → `cc-rb-2-bad`) | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `exit=3, svcCount=0, idemCount=0` |
| 10 | Durable publishing idempotency | Single-tx smoke (`ROLLBACK`) | **PASS** | Identical JSON response on retry |
| 11 | Historical appointment preservation | Single-tx smoke (`ROLLBACK`) | **PASS** | `price_inr=1800` vs catalogue `2500` |
| 12 | Booking V2 acknowledgement validation | Single-tx smoke (`ROLLBACK`) | **PASS** | `SQLSTATE P0001` (`CATALOGUE_CHANGED:`) |
| 13 | Lost-response booking recovery | Single-tx smoke (`ROLLBACK`) | **PASS** | Same ID, `booking_count=1`, UTF-8 `e282b9312c383030` (`₹1,800`) |
| 14 | Atomic administrator rescheduling + failure preservation | Single-tx smoke (`ROLLBACK`) | **PASS** | Moved to 14:00; failed 22:00 move kept 14:00 |
| 15 | Concurrent slot conflict protection | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `wins=1, rejects=1, slotRows=1` |
| 16 | Concurrent publish vs Booking V2 | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `publishExit=0, bookingOutcome=REJECTED` |
| 17 | Conflicting idempotency payload on fresh connection | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | Rejected |
| 17B | Same-key / same-payload booking recovery on fresh connection | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `count=1, price=1200, identityMatch=True` |
| 18 | Cross-transaction publish idempotency (structural JSON equality) | Multi-connection (`-RefreshRpcs`, Dec 24) | **PASS** | `retryExit=0, idemRows=1, exactEqual=True, noExtraMutation=True` |

Machine-readable concurrency report: [local-pg-concurrency-report.json](file:///d:/Be-Blush-Ambur-main/docs/v3/local-pg-concurrency-report.json).

## Remaining Hosted-Platform Limitations (Not Covered by Native PG 19)
- Hosted **Supabase Auth** (GoTrue JWT issuance & session refresh), **PostgREST** HTTP error/range serialization, and **Realtime** WebSocket delivery still require a dedicated isolated **Supabase staging project** (PostgreSQL 17 parity).
- Native PostgreSQL 19.0 passed all SQL/transaction checks; verify final DDL against PostgreSQL 17 in staging before production rollout.
