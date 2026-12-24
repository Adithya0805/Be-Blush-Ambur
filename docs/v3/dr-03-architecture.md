# BE BLUSH Studio OS — DR-03: Unified Customer & Visit Architecture

- **Branch:** `feat/studio-os-digital-receipts`
- **Baseline commit:** `53028ece108d98b633554e15738fbcccb35c5d74`
- **Status:** Architecture & development candidate SQL proposal (awaiting approval — NOT applied to production)
- **Feature flag default:** `VITE_ENABLE_UNIFIED_VISITS` = `false` (disabled by default)

---

## 1. Executive Summary

DR-03 defines the minimal, additive PostgreSQL + TypeScript architecture that unifies **online bookings**, **walk-in customers**, **phone bookings**, **WhatsApp bookings**, **multi-service visits**, and future **digital receipt issuance** without duplicating `public.customers` or replacing `public.bookings` / `public.booking_slots`.

### Core Architectural Decisions (ADRs)

| ADR | Decision | Trade-off & Rationale |
|---|---|---|
| **ADR-01** | **Reuse `public.customers(phone)` as the single customer identity table.** | Normalized 10-digit Indian mobile (`^[6-9][0-9]{9}$`) already backs `bookings.customer_id` (Migration 005). No duplicate customer table is introduced. |
| **ADR-02** | **Add `public.visits`, `public.visit_items`, and `public.visit_requests` (idempotency) — do NOT replace `public.bookings`.** | `public.bookings` + `public.booking_slots` remain the **sole source of truth** for scheduling, chair locks, expiry, and rescheduling. `visits` tracks multi-service snapshots, integer-paise financials, payment confirmation, and future receipt linkage. |
| **ADR-03** | **Avoid competing status fields.** | Scheduling status lives strictly on `bookings.status` (`held`, `confirmed`, `rejected`, `cancelled`, `completed`). `visits.lifecycle_status` tracks visit/service execution (`registered`, `in_service`, `completed`, `cancelled`) and `visits.payment_status` tracks payment separately (`unpaid`, `paid`, `voided`). An existing online booking is **linked** via `visits.booking_id` (UNIQUE), never recreated. |
| **ADR-04** | **All money inside `visits` and `visit_items` is integer paise (`BIGINT` / `INTEGER`).** | Eliminates floating-point rounding drift (`₹125.50` = `12550` paise). Historical `services.price` (rupees integer) is converted authoritatively inside SQL (`price * 100`) and snapshotted immutably onto `visit_items`. |
| **ADR-05** | **Fix silent customer-name overwrite inside the new contract.** | Migration 005's trigger `sync_booking_customer_link()` currently executes `ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name`. DR-03 replaces silent overwrite with an explicit non-destructive `admin_lookup_or_register_customer` RPC (`DO NOTHING` on conflict; returns existing profile with `already_existed: true`) and recommends a scoped trigger update when approved. |
| **ADR-06** | **Mixed-resource (Salon + Bridal) handling uses split linked appointments (`visit_id` grouping) or single-resource enforcement.** | Never weakens existing Bridal Suite eligibility rules. Within a single `booking` row, all selected services must belong to one resource (`salon` or `bridal`). For mixed Salon + Bridal selections in one customer visit, the recommended Phase DR-04 flow creates two atomic sibling `bookings` rows (each with its own chair and consecutive slot allocation) linked under one `visits` parent, OR splits into a separate follow-up appointment. DR-03 enforces **single-resource validation per slot allocation** in the candidate RPC and explicitly flags mixed-resource selections with a structured `MIXED_RESOURCE_NOT_SUPPORTED` error rather than silently assigning the wrong chair. |
| **ADR-07** | **Zero client trust for prices, durations, or slot counts.** | The candidate `admin_register_visit_atomic` RPC reads `public.services` with `FOR SHARE` in deterministic ID order, rejects unknown/unpublished IDs, computes `subtotal_paise`, `total_minutes`, and `slot_count` server-side, and enforces `bookings` -> `booking_slots` canonical lock ordering. |
| **ADR-08** | **Disabled-by-default rollout & zero change to working `WalkInBookingModal`.** | Existing `WalkInBookingModal.tsx`, `ExpressBookingPage`, `api/book-slot.ts`, and `NewVisitDrawer.tsx` (DR-02 prototype) remain unchanged until DR-03 is approved and verified in staging. |

---

## 2. Existing Architecture Audit (Task 1)

### 2.1 Files & Schemas Inspected
- `src/lib/customerService.ts`
- `src/lib/bookingService.ts`
- `src/lib/bookingRules.ts`
- `src/lib/servicesCatalog.ts`
- `src/components/admin/WalkInBookingModal.tsx`
- `src/features/studio-os/modules/visits/NewVisitDrawer.tsx`
- `supabase/migrations/001`–`012`
- `docs/v3/sql/staging-candidates/013`–`016`

### 2.2 Existing Capabilities Worth Reusing
1. **Normalized customer table (`public.customers`, Migration 005):** `phone TEXT PRIMARY KEY CHECK (phone ~ '^[6-9][0-9]{9}$')`, `name`, `vip`, `preferred_chair`, `tags`, `notes`, `created_at`, `updated_at`, RLS policy `customers_admin_only`.
2. **Duplicate-safe customer creation in TS (`createAdminCustomerProfile`):** Performs pre-check + handles PostgreSQL `23505` unique violation by returning `DuplicateCustomerError` with the existing profile.
3. **Session-epoch-protected memory caching (`adminCache.ts` + `customerService.ts`):** Uses `getAdminCacheSessionEpoch()` to reject stale async responses across logout/re-login.
4. **Atomic slot lock engine (`public.bookings` + `public.booking_slots`, Migrations 002, 007, 009, 012, Candidate 014 & 015):**
   - `UNIQUE (date, time, chair)` stops double bookings under concurrency.
   - Canonical lock order: expired holds (`bookings` ASC `FOR UPDATE SKIP LOCKED` -> `booking_slots`) -> target `bookings` -> `booking_slots`.
   - `public.normalize_indian_phone()` strips `+91` / `0` and validates 10-digit Indian mobiles.
   - `public.is_studio_admin()` gates all admin operations via `public.admins`.
5. **Chair eligibility & duration bounds (`src/lib/bookingRules.ts` + SQL Candidates 014/015):**
   - `salon` vs `bridal` resource detection (excluding `pre-bridal` / `pre bridal`).
   - Strict ceiling slot count (`ceil(minutes / 60)`), 360-minute online booking limit.
6. **Catalogue atomic publishing (Candidate 013 + pending Candidate 016):**
   - Candidate 013 implements `catalogue_publish_requests` + `admin_publish_catalogue_changes()`.
   - Pending Candidate 016 removes `services_admin_write` direct DML; unaffected by DR-03 because DR-03 only reads `public.services` (`FOR SHARE`).

### 2.3 Confirmed Integration Gaps & Bugs
| # | Location | Gap / Bug | DR-03 Mitigation |
|---|---|---|---|
| **G1** | `005_customers_and_rls_fixes.sql` (`sync_booking_customer_link`) | `ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name` silently overwrites existing customer names whenever any booking is inserted. | New RPC uses `ON CONFLICT (phone) DO NOTHING`. Trigger fix documented as an explicit follow-up migration candidate (`017` pre-req review). |
| **G2** | `002` / `005` (`bookings.source`) | `CHECK (source IN ('online', 'walkin', 'waitlist'))` lacks `'phone'` and `'whatsapp'`. | Candidate SQL extends `bookings.source` CHECK (backward-compatible) and uses full `('online', 'walkin', 'phone', 'whatsapp', 'waitlist')` on `visits.source`. |
| **G3** | `008_revoke_direct_booking_rpc.sql` (`admin_create_walkin_booking`) | Trusts client-submitted `p_service_name`, `p_price_label`, `p_estimated_minutes`, `p_slot_count`; clamps `slot_count` with `LEAST(6, ...)`; skips holiday, blocked-slot, and operating-hour checks; lacks idempotency. | Candidate `admin_register_visit_atomic` resolves all services authoritatively from `public.services`, checks hours/holidays/blocked slots, preserves exact duration, and enforces durable idempotency. |
| **G4** | `002` (`public.bookings`) | Only one `service_id` FK; multi-service visits concatenate strings into `service_name` without immutable per-service price/duration line-item snapshots. | `public.visit_items` stores one immutable snapshot row per selected service (`service_id`, `name_en`, `name_ta`, `unit_price_paise`, `duration_minutes`, `resource_chair`). |
| **G5** | `002` (`bookings.price_inr`) | Integer rupees only; no discount, subtotal, paid amount, payment status, or payment method columns. | `public.visits` stores `subtotal_paise`, `discount_paise`, `final_amount_paise`, `paid_amount_paise`, `payment_status`, `payment_method`. |
| **G6** | `src/lib/customerService.ts` (`fetchAdminCustomerByPhone`) | Returns `null` both when Supabase client is unavailable AND when phone is missing/invalid — collapsing infrastructure errors into "customer not found". | Domain contract `CustomerLookupResult` explicitly discriminates `'found' | 'not_found' | 'invalid_phone' | 'unauthorized' | 'error'`. |
| **G7** | `src/lib/bookingRules.ts` vs SQL `normalize_indian_phone` | JS `normalizeIndianPhone()` returns 12 digits (`91XXXXXXXXXX`); SQL returns 10 digits (`^[6-9][0-9]{9}$`). | DR-03 contract standardizes `CustomerPhone10` (`^[6-9]\d{9}$`) for customer identity, converting via `toTenDigitIndianMobile` when bridging to `bookingRules.ts`. |
| **G8** | `src/components/admin/WalkInBookingModal.tsx` | Single service dropdown with hardcoded `DESK_SERVICE_OPTIONS` including `'custom-salon'` fallback; no customer lookup, no discount/payment separation. | Kept untouched for production safety; DR-02's `NewVisitDrawer` prototypes the replacement UX. |
| **G9** | `005_customers_and_rls_fixes.sql` (`customers_admin_only`) | `FOR ALL` allows accidental `DELETE` of customer profiles. | DR-03 `visits` uses `ON DELETE RESTRICT` on `customer_phone` so customers with financial/visit history cannot be deleted. |

---

## 3. Target Logical Architecture

```mermaid
flowchart LR
  subgraph Sources["Booking & Visit Channels"]
    ON["Online Express Booking"]
    WI["Walk-in Desk"]
    PH["Phone Booking"]
    WA["WhatsApp Booking"]
  end

  subgraph Core["Authoritative Scheduling (Existing — Unchanged Source of Truth)"]
    CUST["public.customers (PK: phone 10-digit)"]
    BOOK["public.bookings (scheduling status & ref)"]
    SLOTS["public.booking_slots (UNIQUE date,time,chair)"]
    SVC["public.services (published, price, minutes)"]
  end

  subgraph DR03["DR-03 Candidate Extensions (Additive Only)"]
    VIS["public.visits (source, lifecycle, paise totals, payment)"]
    ITEMS["public.visit_items (immutable service snapshots)"]
    IDEM["public.visit_requests (durable idempotency)"]
    RES["Future DR-04+ Receipts (NOT in DR-03)"]
  end

  ON --> BOOK
  WI --> VIS
  PH --> VIS
  WA --> VIS

  BOOK -->|"customer_id -> phone"| CUST
  BOOK -->|"1:N atomic chair locks"| SLOTS
  VIS -->|"customer_phone -> phone (RESTRICT)"| CUST
  VIS -->|"booking_id UNIQUE (link, never recreate)"| BOOK
  VIS -->|"1:N snapshots"| ITEMS
  ITEMS -->|"service_id (RESTRICT)"| SVC
  VIS -.->|"idempotency_key"| IDEM
  VIS -.->|"future phase"| RES
```

---

## 4. Compatibility with Existing Staging Candidates (013–016)

- **013 (`admin_publish_catalogue_changes`):** Fully compatible. `admin_register_visit_atomic` locks `public.services` rows using `FOR SHARE` in ascending ID order so concurrent catalogue publishes cannot create mixed price/duration snapshots inside a single visit.
- **014 (`create_booking_request_v2`):** Fully compatible. Online bookings continue writing `public.bookings` + `public.booking_slots` via `/api/book-slot`. An administrator links an existing online booking into `public.visits` using `booking_id` (unique FK) — never duplicating the booking or slots.
- **015 (`admin_reschedule_booking`):** Fully compatible. Rescheduling updates `bookings` + `booking_slots` atomically; `visits` reads scheduling date/time/chair from the linked `bookings` row instead of duplicating mutable slot fields!
- **016 (`revoke_direct_services_writes`):** Fully compatible. DR-03 never performs direct DML on `public.services`.

---

## 5. Rollout & Verification Boundary

- Candidate SQL resides strictly under `docs/v3/sql/dr-03-candidates/` — **outside** `supabase/migrations/`.
- Live UI integration remains gated behind a disabled-by-default flag (`VITE_ENABLE_UNIFIED_VISITS=false`).
- Official receipt numbering, PDF rendering, WhatsApp dispatch, and online payment capture are explicitly **out of scope** for DR-03.
