# BE BLUSH Studio OS — DR-03: Data Dictionary

All proposed objects are **additive** and placed under `docs/v3/sql/dr-03-candidates/017_unified_customer_visits.candidate.sql` (not in `supabase/migrations/`). Existing tables `public.customers`, `public.bookings`, `public.booking_slots`, `public.services`, `public.holidays`, `public.blocked_slots`, and `public.site_settings` are preserved.

---

## 1. Existing Table Extensions (Backward Compatible)

### `public.bookings` (Migration 002 + 005)
| Change | Current | Proposed | Reason |
|---|---|---|---|
| `source` CHECK | `('online', 'walkin', 'waitlist')` | `('online', 'walkin', 'phone', 'whatsapp', 'waitlist')` | Support all four intake channels without abusing `'walkin'`. |

> **Important:** `public.bookings.status` remains the **single source of truth** for scheduling state (`held`, `confirmed`, `rejected`, `cancelled`, `completed`). `public.bookings.price_inr` remains intact for backward compatibility with existing reports and customer pass RPCs.

### `public.customers` (Migration 005)
- **Primary key:** `phone TEXT PRIMARY KEY CHECK (phone ~ '^[6-9][0-9]{9}$')` (reused as-is; zero duplicate table).
- **Recommended follow-up change (flagged, gated):** Update `sync_booking_customer_link()` trigger to use `ON CONFLICT (phone) DO NOTHING` instead of `DO UPDATE SET name = EXCLUDED.name`, preventing silent overwrite of administrator-curated customer names on repeat bookings.

---

## 2. New Table: `public.visits`

Tracks customer visit identity, intake source, service lifecycle, integer-paise financials, payment confirmation, and optional 1:1 link to `public.bookings`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Immutable visit identifier. |
| `customer_phone` | `TEXT` | `NOT NULL REFERENCES public.customers(phone) ON UPDATE CASCADE ON DELETE RESTRICT` | Links to single normalized 10-digit customer identity; prevents deleting customers with visit history. |
| `booking_id` | `TEXT` | `UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT` | Optional 1:1 link to existing booking row (mandatory for online/scheduled visits; NULL only for unscheduled desk-only records if permitted later). |
| `source` | `TEXT` | `NOT NULL CHECK (source IN ('walkin', 'phone', 'whatsapp', 'online'))` | Channel that originated the visit. |
| `timing` | `TEXT` | `NOT NULL CHECK (timing IN ('now', 'scheduled'))` | Immediate walk-in vs future scheduled appointment. |
| `lifecycle_status` | `TEXT` | `NOT NULL DEFAULT 'registered' CHECK (lifecycle_status IN ('registered', 'in_service', 'completed', 'cancelled'))` | Execution state separated from scheduling (`bookings.status`) and payment. |
| `payment_status` | `TEXT` | `NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'voided'))` | Payment state; scheduled visits default to `'unpaid'`. |
| `payment_method` | `TEXT` | `CHECK (payment_method IS NULL OR payment_method IN ('cash', 'upi', 'card'))` | Required iff `payment_status = 'paid'`. |
| `subtotal_paise` | `BIGINT` | `NOT NULL CHECK (subtotal_paise >= 0)` | Authoritative sum of `visit_items.unit_price_paise`. |
| `discount_paise` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (discount_paise >= 0)` | Admin discount in integer paise (`<= subtotal_paise`). |
| `final_amount_paise` | `BIGINT` | `NOT NULL CHECK (final_amount_paise >= 0)` | Exact `subtotal_paise - discount_paise` (enforced by CHECK). |
| `paid_amount_paise` | `BIGINT` | `NOT NULL DEFAULT 0 CHECK (paid_amount_paise >= 0)` | `0` when `unpaid`, equals `final_amount_paise` when `paid`. |
| `total_duration_minutes` | `INTEGER` | `NOT NULL CHECK (total_duration_minutes > 0 AND total_duration_minutes <= 720)` | Sum of snapshotted `visit_items.duration_minutes`. |
| `resource_chair` | `TEXT` | `CHECK (resource_chair IS NULL OR resource_chair IN ('salon', 'bridal'))` | Chair snapshot at registration (live slot truth lives on `bookings` / `booking_slots`). |
| `notes` | `TEXT` | `NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500)` | Internal studio visit notes. |
| `registered_by` | `UUID` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | Admin actor who registered the visit. |
| `service_started_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when `lifecycle_status` entered `'in_service'`. |
| `completed_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when `lifecycle_status` entered `'completed'`. |
| `paid_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when payment was confirmed. |
| `paid_confirmed_by` | `UUID` | `REFERENCES auth.users(id) ON DELETE RESTRICT` | Admin actor who confirmed payment. |
| `cancelled_at` | `TIMESTAMPTZ` | `NULL` | Timestamp when visit was cancelled. |
| `cancelled_by` | `UUID` | `REFERENCES auth.users(id) ON DELETE RESTRICT` | Admin actor who cancelled visit. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Row creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Maintained by `public.touch_updated_at()`. |

### Table-Level Invariants (`CHECK` Constraints)
1. `chk_visits_discount_le_subtotal`: `discount_paise <= subtotal_paise`
2. `chk_visits_final_exact`: `final_amount_paise = subtotal_paise - discount_paise`
3. `chk_visits_payment_consistency`:
   - `unpaid` -> `paid_amount_paise = 0 AND paid_at IS NULL AND payment_method IS NULL AND paid_confirmed_by IS NULL`
   - `paid` -> `paid_amount_paise = final_amount_paise AND paid_at IS NOT NULL AND payment_method IS NOT NULL AND paid_confirmed_by IS NOT NULL`
   - `voided` -> `lifecycle_status = 'cancelled'`
4. `chk_visits_no_paid_cancelled`: `NOT (lifecycle_status = 'cancelled' AND payment_status = 'paid')` (cancelled visits cannot carry active paid status — future official receipts must require `payment_status = 'paid' AND lifecycle_status <> 'cancelled'`).

### Indexes
- `idx_visits_customer_created ON public.visits (customer_phone, created_at DESC)`
- `idx_visits_lifecycle_payment ON public.visits (lifecycle_status, payment_status, created_at DESC)`
- `idx_visits_booking_id` (implicitly created by `UNIQUE (booking_id)`)

---

## 3. New Table: `public.visit_items`

Immutable line-item snapshots for every service included in a visit. Protects historical receipts and reports from future catalogue price/name/duration edits or unpublishing.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Line-item identifier. |
| `visit_id` | `UUID` | `NOT NULL REFERENCES public.visits(id) ON DELETE RESTRICT` | Parent visit (no cascading delete of financial history). |
| `service_id` | `TEXT` | `NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT` | Reference to catalogue record (services are unpublished, never deleted). |
| `service_name_en` | `TEXT` | `NOT NULL` | Historical English name snapshot at registration time. |
| `service_name_ta` | `TEXT` | `NULL` | Historical Tamil name snapshot at registration time. |
| `unit_price_paise` | `BIGINT` | `NOT NULL CHECK (unit_price_paise >= 0)` | Authoritative `services.price * 100` snapshot (never from client). |
| `is_starting_price` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Snapshot of `services.is_onwards` ("starts from" semantics). |
| `duration_minutes` | `INTEGER` | `NOT NULL CHECK (duration_minutes BETWEEN 5 AND 480)` | Authoritative `services.estimated_minutes` snapshot. |
| `resource_chair` | `TEXT` | `NOT NULL CHECK (resource_chair IN ('salon', 'bridal'))` | Derived server-side resource eligibility at registration time. |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | Display order matching catalogue snapshot. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Snapshot timestamp. |

### Constraints & Indexes
- `UNIQUE (visit_id, service_id)` — prevents duplicate identical service lines within the same visit unless explicit quantities are introduced in a future phase.
- `idx_visit_items_visit_sort ON public.visit_items (visit_id, sort_order ASC)`

---

## 4. New Table: `public.visit_requests` (Durable Idempotency)

Prevents duplicate visits, customers, or bookings during network timeouts, double clicks, and retries. Follows the same pattern as `public.catalogue_publish_requests` (Candidate 013).

| Column | Type | Constraints | Description |
|---|---|---|---|
| `request_id` | `TEXT` | `PRIMARY KEY` | Client-generated UUID/idempotency token (`8..128` chars). |
| `request_hash` | `TEXT` | `NOT NULL` | SHA-256 hex digest of canonical normalized request payload. |
| `actor_user_id` | `UUID` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | Admin who submitted the request. |
| `visit_id` | `UUID` | `NOT NULL REFERENCES public.visits(id) ON DELETE RESTRICT` | Resulting visit record. |
| `response_json` | `JSONB` | `NOT NULL` | Canonical response returned verbatim on idempotent replay. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Request timestamp. |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT (now() + interval '24 hours')` | Retention window for replay checks. |

- `idx_visit_requests_expires ON public.visit_requests (expires_at)`
- RLS enabled with **zero client policies** (accessible exclusively via `SECURITY DEFINER` RPCs).
