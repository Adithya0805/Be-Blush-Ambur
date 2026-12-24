# BE BLUSH 3.0 — Studio OS Phase 2B.9 Staging Readiness Report

## Verified Baseline & Real Database Evidence (19/19 PASS)
- Branch: `feat/beblush-v3-studio-os` (starting commit `7f620f0`, cleanly reconciled with `origin/main` `000ca03`)
- Local PostgreSQL 19.0 (`127.0.0.1:55432 / beblush_studio_test`, `UTF8`):
  - **10 single-transaction scenarios PASS**: `1, 2, 3, 4, 5, 10, 11, 12, 13, 14` + Tamil UTF-8 round-trip (`e282b9312c383030` = `₹1,800`, `booking_count = 1`)
  - **9 multi-connection & durable recovery checks PASS** (`.\scripts\run-local-pg-concurrency.ps1 -RefreshRpcs`, committed in [local-pg-concurrency-report.json](file:///d:/Be-Blush-Ambur-main/docs/v3/local-pg-concurrency-report.json)):
    - `TEST-06`: Concurrent service editing (`wins=1, conflicts=1`)
    - `TEST-07`: Concurrent duplicate ID creation (`wins=1, dbCount=1`)
    - `TEST-08`: Concurrent 350-record capacity enforcement (`wins=1, total=350`)
    - `TEST-09`: Atomic publish rollback with valid `cc-rb-1-ok` first & invalid `cc-rb-2-bad` second (`svcCount=0, idemCount=0`)
    - `TEST-15`: Concurrent slot conflict protection (`wins=1, slotRows=1`)
    - `TEST-16`: Concurrent publish vs Booking V2 (`publishExit=0, bookingOutcome=REJECTED`)
    - `TEST-17`: Conflicting idempotency payload rejected on fresh connection
    - `TEST-17B`: Same-key / same-payload booking recovery on fresh connection (`count=1, historical price=1200`)
    - `TEST-18`: Cross-transaction publish idempotency recovery on fresh connection (`retryExit=0, idemRows=1`)
- **Application verification**: `tsc --noEmit` PASS, unit tests `99 total / 93 pass / 0 fail / 6 skipped`, `vite build` PASS, complete mocked Playwright regression suite `23 passed / 15 viewport-scoped skipped / 0 failed`.

## Staging Migration Candidates (Outside `supabase/migrations/`)
Stored in `docs/v3/sql/staging-candidates/` (zero local-test shim dependencies):
1. [013_catalogue_publish_rpc.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/013_catalogue_publish_rpc.sql) — `catalogue_publish_requests` + `admin_publish_catalogue_changes`
2. [014_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql) — backward-compatible `create_booking_request_v2` (with `FOR SHARE` locking & strict snapshot ID check)
3. [015_admin_reschedule_booking.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/015_admin_reschedule_booking.sql) — canonical lock-ordered `admin_reschedule_booking` (unclamped historical `slot_count`)
4. [016_revoke_direct_services_writes.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql) — revokes direct `services_admin_write` bypass after `013` cutover

> **Note**: All new production flags remain **disabled by default** (`isLiveCataloguePublishingEnabled() === false`). Express Booking and existing Studio OS modules remain intact.

## Isolated Staging Strategy (Zero Paid Infrastructure / Low-RAM Friendly)
- Do **not** pause or delete existing client Supabase projects.
- Do **not** run Docker Desktop / local Supabase containers on the 7.88 GB / 1.31 GB free RAM laptop.
- **Recommended**: Use a single free, isolated **Supabase staging project** (PostgreSQL 17 parity, separate URL & anon/service keys, synthetic seed data only) to verify:
  - Supabase Auth (GoTrue JWT claims)
  - PostgREST RPC execution & HTTP error codes (`409`/`403`/`400`)
  - Actual RLS policies & database grants
  - Realtime WebSocket propagation on `services` / `categories`
  - `/api/book-slot` calling `create_booking_request_v2`
  - Atomic catalogue publishing & atomic admin rescheduling

## Production Release, Backup & Emergency Rollback Plan
1. **Pre-deployment checks**: Full `pg_dump` backup of production database; confirm staging sign-off on PostgreSQL 17; verify backup restore into a clean scratch DB.
2. **Migration sequence**: Apply `013` → `014` → `015` (keeping legacy `create_booking_request` active during canary rollout), verify RPC smoke tests, then apply `016` only after UI switches to `admin_publish_catalogue_changes`.
3. **Feature activation**: Enable live catalogue publishing gate → verify smoke test → switch `/api/book-slot` to `create_booking_request_v2` → enable atomic admin rescheduling.
4. **Emergency rollback**: Toggle publishing gate back to `false`, revert client/API to legacy `create_booking_request`, and (only if needed) re-grant `services_admin_write` policy per rollback block in `016`.
5. **Production smoke-test checklist**: Public service menu load (EN/TA), Express Booking end-to-end, My Booking pass lookup, Studio OS login, read-only Services view, unauthorized role rejection.

## Main Branch Merge Readiness
- `origin/main` (`000ca03`) is already cleanly merged into `feat/beblush-v3-studio-os` (`992306e`).
- PR to `main` will be a clean, conflict-free fast-forward once staging verification and explicit release sign-off complete.
- **Status**: **READY FOR STAGING** (do not merge to `main` or deploy to production yet).
