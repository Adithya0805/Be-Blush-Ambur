# Studio OS Phase 1C — Appointment Query & Pagination Architecture

## Server-Backed Directory Query (`fetchAdminBookingsDirectory`)
Located in `src/lib/bookingService.ts`:
- Uses Supabase PostgREST `.select('*', { count: 'exact' }).range(from, to)` with `pageSize = 25` (bounded `[10..100]`).
- Full-directory search runs server-side across `customer_name`, `reference_code`, `service_name`, and normalized `customer_phone` (`normalizePhoneSearch` strips formatting and matches trailing digits) with a 250ms debounce in `useAppointments.ts`.
- Stale out-of-order responses are discarded via `epochRef` in `useAppointments.ts`.

## Bounded IST Date Presets (`resolvePresetDateRange`)
| Preset | Start Date (IST) | End Date (IST) |
|---|---|---|
| `today` | `todayStr` | `todayStr` |
| `tomorrow` | `todayStr + 1d` | `todayStr + 1d` |
| `upcoming` | `todayStr` | `todayStr + 30d` |
| `history` | `todayStr - 90d` | `todayStr - 1d` |
| `custom` | `customStart \|\| todayStr` | `customEnd \|\| customStart` |

## Waitlist & Overview Sync
- `subscribeAdminActiveWaitlist` polls every 30s only while `document.visibilityState === 'visible'` with an `inFlight` guard.
- `fetchAdminBookingsByDateRange` surfaces `isTruncated: list.length >= 500` so consumers never treat truncated snapshots as complete totals.
