# Studio OS Phase 1D — Calendar Slot & State Rules

All slot states are evaluated in `buildChairTimeline` (`calendarRules.ts`) in `Asia/Kolkata`:

| State | Condition | Interactive Behaviour |
|---|---|---|
| `unknown` | `!dataReady` (`!bookingsReady \|\| !locksReady \|\| error`) | Never treated as available; quick-booking disabled. |
| `holiday` | `findHolidayForDate(settings, dateStr, chairId)` matches | Slot closed; quick-booking disabled. |
| `confirmed` / `completed` | Covered by booking `[hour .. hour + slotCount - 1]` or lock | Multi-hour bookings render as one continuous block at `startHour`; clicking opens `AppointmentDetailDrawer`. |
| `held` | Active unexpired hold (`expiresAtMs > nowMs`) | Rendered with warning styling; clicking opens `AppointmentDetailDrawer` for Confirm/Reject. |
| `blocked` | `booking_slots` / `blocked_slots` has `status === 'blocked'` | Admin can click `Unblock` (never overwrites existing reservations). |
| `past` | `dateStr < todayStr` or (`dateStr === todayStr && hour <= currentIstHour`) | Read-only past hour. |
| `available` | Future operating hour with no active booking, hold (expired holds reclaimed), block, or holiday | Clicking `Book slot` opens `WalkInBookingModal` prefilled with `(date, chairId, hour)`; `Block` blocks that hour. |
