# Studio OS Phase 1C — Appointment Lifecycle & Transitions

All transitions preserve existing Supabase status values (`held`, `confirmed`, `completed`, `cancelled`, `rejected`) and RPC contracts.

| Current Status | Allowed Admin Actions | Guardrails & Server Authority |
|---|---|---|
| `held` (active, `expiresAtMs > nowMs`) | **Confirm**, **Reject**, View Details, Call, WhatsApp | Rejects confirmation if hold expired (`isSlotLockExpired`); calls `admin_confirm_booking` / `admin_reject_booking` RPCs; never shows optimistic success on error. |
| `held` (expired, `expiresAtMs <= nowMs`) | Read-only Details | Excluded from actionable pending counts and active Confirm actions; no automatic client-side deletion. |
| `confirmed` | **Complete** (if `date <= todayStr`), **Reschedule**, **Cancel**, View Details, Call, WhatsApp | Future-dated (`date > todayStr`) appointments cannot be marked completed. Cancel requires confirmation modal. Reschedule pre-validates consecutive chair slots via `evaluateRescheduleHours` and calls `rescheduleAdminBooking`. |
| `completed` | Read-only Details, Call, WhatsApp | Terminal state. |
| `cancelled` / `rejected` | Read-only Details, **Rebook** (opens Walk-In Booking modal prefilled) | Terminal state. |

## Known Server Gap (Documented, No DB Migration Executed)
- `rescheduleAdminBooking` in `src/lib/bookingService.ts` currently deletes existing `booking_slots` before inserting target slots (with best-effort rollback re-insert if the insert fails). A future approved SQL migration implementing a single atomic `admin_reschedule_booking` PostgreSQL function is recommended.
