# Phase 2C — Isolated Cloud CI Supabase Integration Report

**Date:** 2026-12-24  
**Branch:** `feat/beblush-v3-studio-os`  
**Verified Commit:** `d1d82f60979d2cea479cd47c2fa2fa9e5fd40f2b`  
**GitHub Actions Run ID:** [`51523101967`](https://github.com/Adithya0805/Be-Blush-Ambur/actions/runs/51523101967)  
**Outcome:** **PASS (`13/13 passed`, `0 failed`, `0 skipped`, `2m11s`)**  
**Sanitized Artifact:** `supabase-ci-integration-report` → [`docs/v3/ci-evidence/supabase-ci-report.json`](ci-evidence/supabase-ci-report.json)

---

## 1. Infrastructure & Free-Tier Compliance

- **Repository visibility:** `PUBLIC` (`Adithya0805/Be-Blush-Ambur`) — standard Linux GitHub-hosted runners (`ubuntu-latest`, `ubuntu-26.04`) operate within the free public-repository allowance.
- **No paid resources created.** Both existing Supabase Free project slots were left completely untouched (none paused, deleted, linked, or modified).
- **No local Docker installed.** Entire stack ran inside an ephemeral GitHub-hosted Linux runner and was torn down automatically (`Stopped supabase local development setup.`).
- **No local-test SQL shim used.** Real GoTrue Auth, PostgREST, Realtime, Storage API, Kong, and PostgreSQL 17 ran migrations `001`–`012` natively.
- **Workflow file:** [`.github/workflows/supabase-integration.yml`](../../.github/workflows/supabase-integration.yml)
  - Triggers: `workflow_dispatch` plus a narrow `push` trigger scoped strictly to `branches: [feat/beblush-v3-studio-os]` and `paths: ['.github/workflows/supabase-integration.yml', 'scripts/verify-supabase-ci.mjs']` (needed because GitHub blocks `workflow_dispatch` until the workflow file exists on the default branch `main`, and `main` must not be modified).
- **Safety rules verified:** Zero production credentials, zero remote Supabase linking, all production feature flags remain `false`, `origin/main` (`000ca03`) untouched.

## 2. Verified Component Versions

| Component | Version / Image |
| --- | --- |
| Runner | `ubuntu-26.04` (image `20261214.36.1`, runner `2.338.2`) |
| Node.js | `22.24.0` |
| Supabase CLI | `3.8.0` (pinned via `supabase/setup-cli@v1`) |
| PostgreSQL | `17.12` (`public.ecr.aws/supabase/postgres:17.12.0.012`, `server_encoding = UTF8`, `PG_MAJOR=17`, `wal_level=logical`) |
| PostgREST | `public.ecr.aws/supabase/postgrest:v16.8` |
| GoTrue (Auth) | `public.ecr.aws/supabase/gotrue:v2.200.0` |
| Realtime | `public.ecr.aws/supabase/realtime:v2.194.4` |
| Storage API | `public.ecr.aws/supabase/storage-api:v1.112.34` |
| Kong | `public.ecr.aws/supabase/kong:2.8.1` |
| postgres-meta | `public.ecr.aws/supabase/postgres-meta:v1.1.2` |
| Mailpit | `public.ecr.aws/supabase/mailpit:v1.31.3` |

Excluded non-essential containers during CI startup: `studio`, `edge-runtime`, `analytics` (logflare), `vector`, `imgproxy`, `inbucket`.

## 3. Database Initialization

1. `supabase start` automatically applied `supabase/migrations/001_phase1_requirements.sql` through `012_phase3_4_idempotency_lock_order.sql` onto PostgreSQL `17.12`.
2. Verified `current_database() = postgres`, `PostgreSQL 17.12`, `server_encoding = UTF8`, and `PG_MAJOR=17`.
3. Applied staging candidates with `ON_ERROR_STOP=1`:
   - `docs/v3/sql/staging-candidates/013_catalogue_publish_rpc.sql`
   - `docs/v3/sql/staging-candidates/014_create_booking_request_v2.sql`
   - `docs/v3/sql/staging-candidates/015_admin_reschedule_booking.sql`
4. Applied `docs/v3/sql/staging-candidates/016_revoke_direct_services_writes.sql` exclusively during security test `CI-13`.
5. Zero production or customer data was imported; all users, services, and bookings were synthetic.

## 4. Real Integration Test Results (`scripts/verify-supabase-ci.mjs`)

All 13 checks executed against the live ephemeral Supabase stack and actual [`api/book-slot.ts`](../../api/book-slot.ts) handler with **zero mocks**:

| ID | Verification | Result | Observed Evidence |
| --- | --- | --- | --- |
| `CI-01` | GoTrue Auth signup, login & admin mapping | **PASS** | Admin + non-admin JWT sessions issued |
| `CI-02` | PostgREST `anon` publish rejection | **PASS** | `code=42501` |
| `CI-03` | PostgREST non-admin publish rejection | **PASS** | `code=42501` |
| `CI-04` | PostgREST authenticated blocked from direct `create_booking_request_v2` | **PASS** | `code=42501` |
| `CI-05` | Atomic publish + Tamil UTF-8 + durable idempotency via PostgREST | **PASS** | `affected=1`, `exactEqual=true`, `சிஐ ஹைட்ரா ஃபேஷியல்` preserved |
| `CI-06` | Realtime `postgres_changes` propagation on `services` INSERT | **PASS** | `status=SUBSCRIBED`, `wal=logical`, `pubCount=1`, `system=ok:Subscribed to PostgreSQL`, `eventReceived=true` |
| `CI-07` | `api/book-slot` legacy mode (`ENABLE_BOOKING_RPC_V2=false`) | **PASS** | `http=200` |
| `CI-08` | `api/book-slot` V2 rejects missing snapshot | **PASS** | `http=400` |
| `CI-09` | `api/book-slot` V2 rejects stale price | **PASS** | `http=409`, `code=CATALOGUE_CHANGED` |
| `CI-10` | `api/book-slot` V2 lost-response recovery after price increase | **PASS** | `http=200`, `sameId=true`, `label=₹1,500` (recovered original booking after bump to `₹2,100`) |
| `CI-11` | Legacy booking idempotency survives V2 flag rollback | **PASS** | `http=200`, `sameId=true` |
| `CI-12` | Atomic admin reschedule + failed move preservation via PostgREST | **PASS** | `movedTo=16`, invalid move rejected, `preserved=16` |
| `CI-13` | Candidate `016` blocks direct admin writes while RPC publish succeeds | **PASS** | `directErrCode=42501`, `rpcPrice=2250` |

### Realtime Timing Evidence

- `06:04:55.198Z`: `wal_level=logical`, `services_in_publication=1`.
- `06:04:56.677Z`: Realtime emitted `{"message":"Subscribed to PostgreSQL","status":"ok","extension":"postgres_changes","channel":"ci-services-watch"}` (~1.48s after Phoenix `SUBSCRIBED`).
- `06:04:56.749Z`: `CI-05` published `ci-hydra-ta`.
- `06:04:56.797Z`: `CI-06` received the real `postgres_changes` `INSERT` event (**48 ms** propagation latency).
- `06:06:00.536Z`: `Stopped supabase local development setup.`

## 5. Prior CI Run History (Root Causes Resolved)

| Run ID | Commit | Outcome | Root Cause & Fix |
| --- | --- | --- | --- |
| `51521931524` | `bbf9750` | Fail | `supabase init --force` did not create `supabase/config.toml` under CLI `3.8.0` → wrote explicit minimal `config.toml` with `major_version = 17` (`a196789`). |
| `51522319897` | `421000d` | Fail | After confirming `001`–`012` auto-applied and `CI-01`–`CI-05` passed, `CI-06` missed the Realtime event because the INSERT fired before Realtime finished compiling `postgres_changes`. |
| `51522636804` | `f52f17a` | Fail | Waiting only for Phoenix `SUBSCRIBED` still fired the INSERT ~74 ms later before the backend `system` ack (`Subscribed to PostgreSQL`) arrived. |
| `51523101967` | `d1d82f6` | **PASS** | Waited deterministically for Realtime `system` event (`status: 'ok'`, `Subscribed to PostgreSQL`) and added publication/log diagnostics → **13/13 PASS**. |

Note: GitHub Actions emits a non-fatal annotation noting that `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`, and `supabase/setup-cli@v1` target Node 20 and run forced on Node 24.

## 6. Remaining Managed-Platform Differences & Release Gates

Local PostgreSQL `19.0` concurrency testing (Phase 2B.8/2B.9 local sign-off: 19/19 PASS) and isolated cloud CI Supabase `PostgreSQL 17.12` integration testing (**13/13 PASS**) are both complete. The following hosted-platform items still require separate approval before production release:

1. **Hosted Supabase pooling & runtime parity:** Supavisor/PgBouncer transaction-mode pooling behavior, hosted GoTrue SMTP/email redirects, and hosted Realtime tenant quotas/TLS WebSocket behavior are not reproduced by ephemeral single-node CI containers.
2. **Production backup & restore rehearsal:** Take a verified production `pg_dump` backup and rehearse restoring into a scratch database before applying any candidate migration.
3. **Vercel serverless runtime verification:** Verify `api/book-slot.ts` cold starts, environment variables, and rate-limiting behavior on a Vercel Preview deployment pointed at an approved staging project.
4. **Sequential feature-flag activation & rollback drill:** Roll out `013` → `VITE_ENABLE_ATOMIC_CATALOGUE_PUBLISH` → `014` → `ENABLE_BOOKING_RPC_V2` → `015` → `VITE_ENABLE_ATOMIC_ADMIN_RESCHEDULE` → `016` direct-write revocation.
5. **Production smoke test & PR merge:** Execute EN/TA public menu, Express Booking, My Booking pass, Studio OS login, and unauthorized-role rejection checks before merging a reviewed PR from `feat/beblush-v3-studio-os` into `main`.
