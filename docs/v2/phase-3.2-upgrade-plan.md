# BE BLUSH 2.0 — Phase 3.2 Controlled Existing Supabase Upgrade Plan

- **Date**: 2026-12-18
- **Branch**: `feat/beblush-v2-express-booking`
- **Target**: Existing Be-Blush-Ambur Supabase Project (Read-Only Inspected; **Zero Production Mutations Executed**)

---

## 1. Backup & Recovery Status (BLOCKER)
- **Automated Backup Status**: **BLOCKED from local workspace** (`pg_dump`, `supabase` CLI, `docker`, and `SUPABASE_DB_URL` / `SUPABASE_SERVICE_ROLE_KEY` are not present on this host).
- **Mandatory Owner Action Before Upgrade**:
  1. In **Supabase Dashboard -> Database -> Backups**, verify/trigger a point-in-time or daily backup (or run `pg_dump --format=custom --no-owner --no-privileges "$SUPABASE_DB_URL" > beblush_pre_upgrade_$(date +%F).dump` from a secure admin shell — **never commit `.dump` or CSVs to Git**).
  2. Export CSV/JSON snapshots of `bookings`, `booking_slots`, `customers`, `services`, `categories`, `site_settings`, `admins`, `waitlist`, and `storage.objects` metadata to a secure offline location.
  3. Verify backup readability (`pg_restore --list` or non-empty table row counts) before executing any SQL migration.

---

## 2. Schema Reconciliation (`001`–`008` Existing vs `009`–`011` Missing)

| Baseline Observation | Repository Migration Mapping | Reconciliation Action |
| --- | --- | --- |
| `114` published services, `8` categories (verified live via read-only REST), `4` bookings, `7` slot records, `3` customers, `1` admin, `32` public tables, RLS enabled | Corresponds to `001`–`008` already applied out-of-band (even though `supabase_migrations.schema_migrations` is empty) | **Do NOT rerun `001`–`008`** |
| Existing 9-arg `create_booking_request` | `004`/`007` signature; `008` revoked `anon` | Drop 8/9-arg overloads atomically in `009` and replace with 11-arg `create_booking_request` (`DEFAULT NULL` for new args) |
| Missing `booking_idempotency`, `api_rate_limits`, `check_rate_limit()` | Defined in `009` + cleaned up in `010` | Apply `009` then `010` |
| Missing `waitlist.service_ids` & updated `create_waitlist_request` | Defined in `010` | Apply `010` (`ADD COLUMN IF NOT EXISTS`) |
| Missing `release_expired_holds()` | Defined in `011` (hardened with `FOR UPDATE SKIP LOCKED`) | Apply `011` |

---

## 3. Data Preservation Assessment
- **Existing `bookings` (4 rows, 1 confirmed), `booking_slots` (7 rows), `customers` (3 rows), `services` (114 rows), `categories` (8 rows), `admins` (1 row), `site_settings`, `client_onboarding`**: **100% preserved** (`009`–`011` contain zero `TRUNCATE`, zero `DELETE` of active rows, and zero destructive column drops).
- Historical bookings created under the previous 15-minute grace rule retain their `slot_count` during `reschedule_booking_pass` (`009`/`010`).

---

## 4. Exact Ordered SQL Migration Plan (Do NOT Execute Until Approved)

### Pre-Migration Read-Only Checks
1. Confirm baseline counts (`services`, `categories`, `bookings`, `booking_slots`, `customers`, `admins`) and verify `pg_proc` signatures for `create_booking_request`.
2. Confirm verified backup is stored securely outside Git.

### Ordered Execution
1. **Apply `supabase/migrations/009_phase1_booking_engine_hardening.sql`**:
   - Creates `booking_idempotency` and `api_rate_limits` (RLS enabled, no public policies).
   - Creates `check_rate_limit()` (`service_role` only).
   - Atomically replaces 8/9-arg `create_booking_request` with 11-arg `create_booking_request` (strict `ceil(total_minutes / 60)`, `> 360m` rejection, idempotency), revokes `PUBLIC`/`anon`/`authenticated`.
   - Updates `reschedule_booking_pass` to preserve historical `slot_count`; revokes `anon`/`authenticated` on `lookup_booking_pass`, `reschedule_booking_pass`, `cancel_booking_pass`.
2. **Apply `supabase/migrations/010_phase2_1_review_fixes.sql`**:
   - Adds expired-row cleanup to `check_rate_limit()`.
   - Enforces explicit `salon` vs `bridal` chair eligibility and fresh live `bookings` status on idempotency recovery in `create_booking_request`.
   - Rejects expired holds in `reschedule_booking_pass`, `cancel_booking_pass`, and `admin_confirm_booking`.
   - Adds `waitlist.service_ids TEXT[]` and backward-compatible `create_waitlist_request`.
3. **Apply `supabase/migrations/011_phase3_tx_cleanup_and_compat.sql`**:
   - Creates `release_expired_holds(p_booking_id)` (`service_role` only) using `FOR UPDATE SKIP LOCKED` on `public.bookings` so concurrent `admin_confirm_booking` / `create_booking_request` calls never deadlock.

### Post-Migration Read-Only Checks
1. Verify `pg_proc` shows single 11-arg `create_booking_request`, `check_rate_limit`, `release_expired_holds`, and `proacl` grants `EXECUTE` ONLY to `service_role` for protected RPCs.
2. Verify row counts of `services` (114), `categories` (8), `bookings` (4), `booking_slots` (7), `customers` (3), `admins` (1) are unchanged.

---

## 5. Compatibility, Downtime & Forward-Fix Strategy
- **Zero-Downtime DB DDL**: `009`–`011` run inside PostgreSQL DDL transactions; `create_booking_request` retains `DEFAULT NULL` for new params so existing `/api/book-slot` calls remain compatible.
- **Old Cached Browser Tabs**: Tabs cached before cutover calling `anon.rpc('lookup_booking_pass')` directly will receive `permission denied` after `009` revokes `anon` access and must reload to use `/api/booking-pass`.
- **Coordinated Cutover**: Backup -> Apply `009`, `010`, `011` -> Merge/Deploy Vercel `feat/beblush-v2-express-booking`.
- **Forward-Fix / Rollback**: Revert Vercel deployment for UI issues; apply forward-fix SQL for RPC issues. **Never** restore `anon` `EXECUTE` on `create_booking_request` or pass RPCs.

---

## 6. Non-Destructive Production Smoke-Test Procedure (For Later Approval)
1. **Public Read-Only**: Load `/`, `/#slots`, verify `114` published services load, EN/TA toggle works, zero console errors.
2. **Controlled Synthetic Booking**: Create 1 synthetic booking (`TEST Smoke`) via `/#slots` -> verify Admin `Today` shows it -> Admin confirms -> Customer `BookingSuccess` / `My Booking` reflects `Confirmed` -> Admin cancels/deletes synthetic `TEST Smoke` row (restoring exact baseline counts).
3. **Staging Guard Intact**: `stagingEnv.ts` remains active and continues blocking any automated destructive test suite from running against production.
