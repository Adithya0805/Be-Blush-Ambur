# Phase 2D — Final Cutover Safety & Release Preparation Report

**Date:** 2026-12-24  
**Branch:** `feat/beblush-v3-studio-os` (**FROZEN for release review**)  
**Baseline commit:** `f9ba0e64aee4b6f611904e0feb934c0e3d671831`  
**Tested code commit:** `38286f1` (`8570e5f` + `CI-17` phone normalization query)  
**GitHub Actions Run ID:** [`51525991547`](https://github.com/Adithya0805/Be-Blush-Ambur/actions/runs/51525991547)  
**Outcome:** **PASS (`17/17` real Supabase PostgreSQL 17.12 integration tests, `0 failed`, `2m50s`)**  
**Sanitized Artifact:** `supabase-ci-integration-report` → [`ci-evidence/supabase-ci-report.json`](ci-evidence/supabase-ci-report.json)

---

## 1. Cross-Version Booking Recovery Implementation

Previously, `api/book-slot.ts` hashed different payloads for V1 (`basePayload`) and V2 (`basePayload` + `expectedPriceInr`/`expectedDurationMinutes`/`expectedServices`), so retrying an unresolved booking across an `ENABLE_BOOKING_RPC_V2` toggle caused an idempotency-hash mismatch.

**Implemented trusted server-side fix (zero bypass for new bookings, zero automatic V1 fallback):**

1. **`docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql`:**
   - Added backward-compatible columns to `public.booking_idempotency`:
     - `contract_version TEXT NOT NULL DEFAULT 'v1' CHECK (contract_version IN ('v1', 'v2'))` (existing pre-`014` V1 rows automatically resolve to `'v1'`).
     - `base_request_hash TEXT` (stores base V1 hash for V2 rows).
   - Replaced 14-arg overload with canonical 15-arg `create_booking_request_v2(..., p_base_request_hash TEXT DEFAULT NULL)` (`service_role` only).
   - Inside `pg_advisory_xact_lock`, compares `v_idem.request_hash` against `p_base_request_hash` when `contract_version = 'v1'`, and against `p_request_hash` when `contract_version = 'v2'`.
2. **`api/book-slot.ts`:**
   - Always stores `baseRequestHash` for new **V1** bookings even when the updated frontend supplies valid V2 snapshot fields while `ENABLE_BOOKING_RPC_V2` is disabled.
   - Always enforces fail-closed IP and phone rate limits **before** checking idempotency.
   - Looks up active `public.booking_idempotency` rows via trusted `service_role`.
   - Recovers `v1` rows strictly via `create_booking_request` after matching `baseRequestHash`.
   - Recovers `v2` rows strictly via `create_booking_request_v2` (matching full `v2RequestHash` whenever snapshots are supplied, or `base_request_hash` for legacy-shape rollback retries).
   - Rejects genuinely conflicting payloads (including altered snapshots) with HTTP `409 Idempotency key conflict`.
   - Rejects new bookings under `ENABLE_BOOKING_RPC_V2=true` missing valid snapshots with HTTP `400`.
3. **`.github/workflows/supabase-integration.yml`:**
   - Expanded `paths:` trigger to include `api/book-slot.ts` and `docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql`.

## 2. Real Supabase PostgreSQL 17.12 CI Results (`51525991547`)

| ID | Check | Status | Evidence |
| --- | --- | --- | --- |
| `CI-01` | GoTrue Auth signup, login & admin mapping | **PASS** | Admin + non-admin JWT sessions issued |
| `CI-02` | PostgREST `anon` publish rejection | **PASS** | `code=42501` |
| `CI-03` | PostgREST non-admin publish rejection | **PASS** | `code=42501` |
| `CI-04` | PostgREST authenticated blocked from direct `create_booking_request_v2` | **PASS** | `code=42501` |
| `CI-05` | Atomic publish + Tamil UTF-8 + durable idempotency | **PASS** | `affected=1`, `exactEqual=true` |
| `CI-06` | Realtime `postgres_changes` propagation on `services` INSERT | **PASS** | `status=SUBSCRIBED`, `pubCount=1`, `wal=logical`, `system=ok:Subscribed to PostgreSQL`, `eventReceived=true` |
| `CI-07` | `api/book-slot` legacy mode (`ENABLE_BOOKING_RPC_V2=false`) | **PASS** | `http=200` |
| `CI-08` | `api/book-slot` V2 rejects missing snapshot | **PASS** | `http=400` |
| `CI-09` | `api/book-slot` V2 rejects stale price | **PASS** | `http=409`, `code=CATALOGUE_CHANGED` |
| `CI-10` | `api/book-slot` V2 lost-response recovery after price increase | **PASS** | `http=200`, `sameId=true`, `label=₹1,500` |
| `CI-11` | Legacy booking idempotency survives rollback (`V1 -> V1`) | **PASS** | `http=200`, `sameId=true` |
| `CI-12` | Atomic admin reschedule + failed move preservation | **PASS** | `movedTo=16`, `preserved=16` |
| `CI-13` | Candidate `016` blocks direct admin writes while RPC succeeds | **PASS** | `directErrCode=42501`, `rpcPrice=2250` |
| `CI-14` | Cross-version recovery: `V1` booking recovered after `V2` activation (with & without snapshot) | **PASS** | `withSnapHttp=200`, `noSnapHttp=200`, `sameId=true`, `price=₹1,500` |
| `CI-15` | Cross-version recovery: `V2` booking recovered after `V2` deactivation (with & without snapshot) | **PASS** | `withSnapHttp=200`, `noSnapHttp=200`, `sameId=true`, `price=₹1,500` |
| `CI-16` | Conflicting payload rejected across `V1`/`V2` transitions & new `V2` requires snapshot | **PASS** | `v1ToV2Conflict=409`, `v2ToV1BaseConflict=409`, `v2ToV1SnapConflict=409`, `newV2NoSnap=400` |
| `CI-17` | New `V1` booking with snapshots stores `baseRequestHash` & recovers under `V1` and `V2` | **PASS** | `statuses=200/200/200/200`, `bookingCount=1`, `contract=v1`, `price=₹2,100` |

## 3. Local Application Regression Results

- `node --check scripts/verify-supabase-ci.mjs`: **PASS** (`38286f1`)
- `npm.cmd run lint` (`tsc --noEmit`): **PASS** (exit `0`, `8570e5f`)
- `npm.cmd test`: **PASS** (`101 total / 95 pass / 0 fail / 6 skipped`, `5.8s`, `8570e5f`)
- `npm.cmd run build`: **PASS** (`2.22s`, `8570e5f`)
- Full mocked Playwright regression suite (`express-booking` + `studio-os-phase1a` through `2b`): **PASS** (`23 passed / 15 viewport-scoped skipped / 0 failed`, `1.9m`, `44ed15c`)
- Prior local PostgreSQL `19.0` concurrency/security suite (`docs/v3/local-pg-concurrency-report.json`): **19/19 PASS** (unchanged)

## 4. Cutover & Recovery Documentation Prepared

- [`production-backup-recovery-runbook.md`](production-backup-recovery-runbook.md) — Production DB identity check, PG 17+ `pg_dump`/`pg_restore`, SHA-256 verification, private scratch restore rehearsal, separate `gallery` Storage object mirror, strict ban on uploading dumps/PII to GitHub.
- [`production-cutover-plan.md`](production-cutover-plan.md) — Exact 8-step ordered cutover (`backup -> PR -> 013–015 -> merge/build flags off -> one-flag-at-a-time -> smoke tests -> 016 after legacy writers retired -> rollback verification`) plus managed Supabase & Vercel differences.
- [`final-production-release-checklist.md`](final-production-release-checklist.md) — Updated with Phase 2D verification status.

## 5. Safety Confirmation

- Zero production migrations applied.
- Zero production backups executed.
- Zero production feature flags enabled (`ENABLE_BOOKING_RPC_V2`, `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH`, `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE` remain `false`).
- Zero changes to `main` (`000ca03`), live production (`d107928`), or existing Supabase Free projects.
- Zero paid infrastructure provisioned.
