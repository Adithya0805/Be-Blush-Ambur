# BE BLUSH Studio OS — DR-03: Security & Reliability Review

## 1. Threat Model & Mitigations

| Threat | Vector | DR-03 Control |
|---|---|---|
| **Unauthorized PII exposure** | Anonymous or non-admin user queries `customers`, `visits`, `visit_items`, or `visit_requests`. | RLS enabled on all tables; `REVOKE ALL` from `PUBLIC`/`anon`; `SELECT` policies gated strictly by `public.is_studio_admin()`; `visit_requests` has zero client policies. |
| **Privilege escalation via RPC** | Anonymous or non-admin authenticated user calls `admin_*` RPCs directly through PostgREST. | Every candidate RPC checks `auth.uid() IS NOT NULL` AND `public.is_studio_admin()`, raising `ERRCODE '42501'`. `EXECUTE` revoked from `PUBLIC` and `anon`, granted only to `authenticated`. |
| **`SECURITY DEFINER` search_path hijacking** | Attacker creates shadowing functions/tables in a writable schema. | All candidate RPCs declare `SET search_path = public, pg_temp` and schema-qualify all table and function references. |
| **Direct table mutation bypass** | Admin UI or compromised token writes bogus `paid_amount_paise = 0` or negative discounts directly into `visits` / `visit_items`. | `REVOKE INSERT, UPDATE, DELETE` from `anon, authenticated` on `visits`, `visit_items`, and `visit_requests`. All writes flow exclusively through validated `SECURITY DEFINER` RPCs. |
| **Client-side price / duration tampering** | Crafted request supplies `price_paise = 1` or `duration_minutes = 5` for a Bridal package. | Candidate RPC ignores client prices and durations completely; reads `public.services` with `FOR SHARE` in deterministic ascending ID order. |
| **Duplicate customer profiles under concurrency** | Two reception devices register `9000000001` simultaneously. | `public.customers.phone` is PRIMARY KEY (`^[6-9][0-9]{9}$`); `admin_lookup_or_register_customer` uses `INSERT ... ON CONFLICT (phone) DO NOTHING` and re-reads the committed row. |
| **Silent customer data overwrite** | Repeat walk-in or typoed name overwrites VIP customer's curated profile. | `admin_lookup_or_register_customer` never executes `DO UPDATE` on conflict; returns `already_existed: true` with the existing authoritative profile. **Audit finding:** Migration 005's `sync_booking_customer_link()` trigger still performs `DO UPDATE SET name = EXCLUDED.name` — flagged for controlled fix prior to DR-03 activation. |
| **Duplicate visits / double charging on retry** | Double-click or lost HTTP response after commit causes second submission. | `public.visit_requests` stores `(request_id, request_hash, actor_user_id, visit_id, response_json)`. Exact replay returns original `response_json`; mismatched payload with same `request_id` raises `ERRCODE '22023'` / `'P0001'`. |
| **Deadlock / slot double-booking** | Simultaneous walk-in registration, online booking, reschedule, or expiry cleanup. | Canonical global lock order matching Migration 012 & Candidates 014/015: `public.bookings` (expired holds `ORDER BY id ASC FOR UPDATE SKIP LOCKED`) -> `public.services` (`ORDER BY id ASC FOR SHARE`) -> target `public.bookings` -> `public.booking_slots` (ascending hour) -> insert. `UNIQUE (date, time, chair)` guarantees zero double bookings. |
| **Stale session async corruption** | Admin logs out while RPC/lookup is in flight; response updates the next session's UI state. | Domain contracts require `sessionEpoch` captured before async invocation and verified immediately before submission and before applying state updates (reusing `adminCache.ts` `getAdminCacheSessionEpoch()`). |
| **Uncertain network outcome** | Request times out after DB commit. | Client retains original `request_id` + canonical payload; reconciles via `request_id` replay before offering a new submission. Never silently creates a new `request_id`. |
| **Public Realtime PII leak** | Realtime subscription broadcasts `visits` or `customers`. | **Explicit exclusion:** `visits`, `visit_items`, `visit_requests`, and `customers` MUST NOT be added to `supabase_realtime` publication. |
| **Destructive history loss** | Deleting a customer or visit cascades away financial records. | `ON DELETE RESTRICT` on `visits.customer_phone`, `visits.booking_id`, `visit_items.visit_id`, and `visit_items.service_id`. |

---

## 2. RLS & Grants Matrix (Candidate 017)

| Object | `PUBLIC` | `anon` | `authenticated` (non-admin) | `authenticated` (admin) | `service_role` |
|---|---|---|---|---|---|
| `public.visits` | NONE | NONE | `SELECT` -> 0 rows | `SELECT` only (no direct DML) | Full |
| `public.visit_items` | NONE | NONE | `SELECT` -> 0 rows | `SELECT` only (no direct DML) | Full |
| `public.visit_requests` | NONE | NONE | NONE (0 policies) | NONE (0 policies) | Full |
| `admin_lookup_or_register_customer` | REVOKE | REVOKE | Rejected (`42501`) | `EXECUTE` | `EXECUTE` |
| `admin_register_visit_atomic` | REVOKE | REVOKE | Rejected (`42501`) | `EXECUTE` | `EXECUTE` |
| `admin_confirm_visit_payment` | REVOKE | REVOKE | Rejected (`42501`) | `EXECUTE` | `EXECUTE` |

---

## 3. Release Gate & Flag Safety

- **Release flag:** `VITE_ENABLE_UNIFIED_VISITS` defaults to `false`.
- **No production changes:** Candidate SQL lives under `docs/v3/sql/dr-03-candidates/`, outside `supabase/migrations/`.
- **Legacy compatibility:** Existing `bookings`, `booking_slots`, `api/book-slot.ts`, `create_booking_request`, `create_booking_request_v2`, and `WalkInBookingModal.tsx` remain 100% functional and unchanged.
- **No official receipt issuance or public lookup:** Customer contact details, visit history, and future receipts remain strictly administrator-only until a dedicated, signed, privacy-reviewed customer receipt token contract is approved in a later phase.
- **Prerequisite before activating DR-03 in staging:**
  1. Fix `sync_booking_customer_link()` silent overwrite (replace `DO UPDATE SET name = EXCLUDED.name` with `DO NOTHING`).
  2. Run `docs/v3/sql/dr-03-candidates/017_verify_dr03_local.sql` against the isolated PostgreSQL test cluster (`127.0.0.1:55432` / `beblush_studio_test`) once started by the user.
  3. Run real Supabase Auth/PostgREST/RLS verification in isolated CI (PostgreSQL 17).
