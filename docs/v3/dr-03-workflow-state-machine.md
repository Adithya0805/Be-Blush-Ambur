# BE BLUSH Studio OS — DR-03: Workflow & State Machine

DR-03 intentionally separates four independent concerns so that **future scheduled visits never require upfront payment**, **existing online bookings are linked rather than duplicated**, and **cancelled appointments can never carry paid receipts**.

---

## 1. Separated Concerns

| Concern | Authoritative Location | Values |
|---|---|---|
| **Customer identity** | `public.customers` | Exists (`phone` PK) or registered non-destructively |
| **Scheduling / slot lock** | `public.bookings.status` + `public.booking_slots` | `held`, `confirmed`, `rejected`, `cancelled`, `completed` |
| **Visit execution** | `public.visits.lifecycle_status` | `registered`, `in_service`, `completed`, `cancelled` |
| **Payment confirmation** | `public.visits.payment_status` | `unpaid`, `paid`, `voided` |

---

## 2. Visit Lifecycle State Machine

```mermaid
stateDiagram-v2
  [*] --> registered: Register visit / link online booking
  registered --> in_service: Start service (optional desk step)
  registered --> completed: Complete service directly (quick desk visit)
  registered --> cancelled: Cancel visit (before completion)
  in_service --> completed: Finish all services
  in_service --> cancelled: Abort / cancel visit
  completed --> [*]
  cancelled --> [*]
```

### Allowed `lifecycle_status` Transitions
| From | To | Guard Conditions |
|---|---|---|
| `(new)` | `registered` | Admin authenticated; valid 10-digit mobile; valid `source`; >=1 published service (or valid linked `bookings.id`). |
| `registered` | `in_service` | Linked booking (if any) must be `confirmed` (or active `held` confirmed atomically). Sets `service_started_at = now()`. |
| `registered` | `completed` | Allowed for quick walk-ins; sets `completed_at = now()`. Linked booking status updated to `completed` inside the same transaction. |
| `in_service` | `completed` | Sets `completed_at = now()`. Linked booking status updated to `completed`. |
| `registered` | `cancelled` | Sets `cancelled_at = now()`, `cancelled_by = auth.uid()`. Releases active `booking_slots` via canonical lock order. If `payment_status = 'paid'`, **REJECT** until payment is voided/refunded explicitly. |
| `in_service` | `cancelled` | Same cancellation guard as above. |

### Rejected `lifecycle_status` Transitions
- `completed` -> `registered`, `in_service`, or `cancelled` (terminal — prevents rewriting completed historical services).
- `cancelled` -> `registered`, `in_service`, or `completed` (terminal — create a new visit instead).

---

## 3. Payment State Machine

```mermaid
stateDiagram-v2
  [*] --> unpaid: Visit registered (scheduled or immediate)
  unpaid --> paid: Explicit admin payment confirmation (cash/upi/card)
  unpaid --> voided: Visit cancelled while unpaid
  paid --> voided: Explicit refund/void (if visit cancelled via future finance phase)
  voided --> [*]
```

### Allowed `payment_status` Transitions
| From | To | Guard Conditions |
|---|---|---|
| `(new)` | `unpaid` | Default for **all** scheduled visits and immediate visits before payment confirmation. |
| `unpaid` | `paid` | Requires `lifecycle_status <> 'cancelled'`, `payment_method IN ('cash', 'upi', 'card')`, valid `discount_paise <= subtotal_paise`, `paid_amount_paise = final_amount_paise`, and explicit confirmation timestamp + actor. **Does NOT issue an official receipt number in DR-03.** |
| `unpaid` | `voided` | Only when `lifecycle_status = 'cancelled'`. |
| `paid` | `voided` | Deferred to formal refund/void workflow (DR-04+); never silently overwritten. |

### Hard Rules
1. **Scheduled visits never require payment at registration:** `timing = 'scheduled'` initializes `payment_status = 'unpaid'`, `paid_amount_paise = 0`, `payment_method = NULL`.
2. **Cancelled appointments cannot generate paid receipts:** Enforced both in TypeScript (`canIssueReceiptForVisit`) and PostgreSQL (`CHECK (NOT (lifecycle_status = 'cancelled' AND payment_status = 'paid'))`).
3. **Discount changes invalidate prior confirmation:** Any edit to service items or discount must reset payment confirmation before confirming `paid`.
4. **Future receipt eligibility predicate (for DR-04+):**
   ```
   eligible = (visit.payment_status === 'paid')
           && (visit.lifecycle_status !== 'cancelled')
           && (visit.paid_amount_paise === visit.final_amount_paise)
           && (visit.final_amount_paise === visit.subtotal_paise - visit.discount_paise)
   ```

---

## 4. Linking Existing Online Bookings (Zero Duplication)

When a customer arrives for an existing online booking (`bookings.source = 'online'`):
1. Administrator opens the existing booking (status `confirmed` or active `held`).
2. `admin_link_booking_to_visit` (future/candidate RPC) checks `visits.booking_id` uniqueness.
   - If a visit already exists for `booking_id` -> returns that existing visit (`already_linked: true`) without creating a second visit or booking.
   - Otherwise -> creates one `visits` row referencing the existing `bookings.id`, `customer_phone = bookings.customer_id`, `source = 'online'`, `payment_status = 'unpaid'`, and snapshots the booking's authoritative service record(s) into `visit_items`.
3. **Never** calls `create_booking_request`, `admin_create_walkin_booking`, or inserts new `booking_slots`.

---

## 5. Multi-Service Scheduling & Resource Rules

### Single-Resource Per Appointment Slot Allocation
- Authoritative chair classification reuses Migration 012 / 014 / 015 rules:
  - `bridal`: `id LIKE 'mk-%'`, `id IN ('hd-bridal', 'muhurtham-bridal', 'reception-glam', 'party-event-look')`, or name matching `(bridal|muhurtham|reception|engagement|airbrush|party makeover)` excluding `pre-bridal` / `pre bridal`.
  - `salon`: everything else.
- Every selected service in a single booking allocation must match the target chair (`p_chair`).
- If a selection mixes `salon` and `bridal` services, the candidate RPC rejects cleanly with `MIXED_RESOURCE_NOT_SUPPORTED` (`ERRCODE '22023'`). No chair is guessed and no partial slot lock is acquired.
- **Recommended path for mixed Salon + Bridal visits (DR-04):** Split into two explicit atomic chair allocations linked by a shared `parent_visit_id` (each independently schedulable, reschedulable, and cancellable without weakening Bridal Suite exclusivity).

### Consecutive Slot Calculation
- `total_minutes = SUM(services.estimated_minutes)` from authoritative locked DB rows.
- `slot_count = ceil(total_minutes / 60.0)` (strict ceiling, `GREATEST(1, ...)`).
- Online/public cap remains `360` minutes (`6` slots). Admin desk visits reject `> 360` minutes on single slot allocations unless explicitly scheduled as split appointments (avoids overflowing operating hours or silently truncating slot count).
- Operating hours, `public.holidays`, `public.blocked_slots`, and `Asia/Kolkata` past-hour rules are checked inside the atomic DB transaction against `public.site_settings`.
