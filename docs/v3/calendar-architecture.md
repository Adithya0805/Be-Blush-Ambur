# Studio OS Phase 1D — Calendar Architecture

- **Module Entry**: `src/features/studio-os/modules/calendar/LiveCalendarModule.tsx` (lazy-loaded via `React.lazy` in `StudioOsApp.tsx`).
- **State & Fetching Hook**: `useStudioCalendar.ts`
  - Computes bounded IST `CalendarDateBounds` via `resolveCalendarRange(viewMode, selectedDate)`.
  - Fetches `fetchAdminBookingsByDateRange(startDate, endDate)` and `fetchAdminSlotLocksByDateRange(startDate, endDate)` in parallel.
  - Guards out-of-order responses with `epochRef`.
  - Tracks `bookingsReady`, `locksReady`, `fromCache`, `isTruncated` (>500 bookings), and `error` independently.
  - Resolves selected appointment from loaded range or `fetchAdminBookingById(selectedBookingId)`.
- **Pure Scheduling Rules**: `calendarRules.ts`
  - `resolveCalendarRange` & `shiftCalendarDate` (IST, leap years, year rollovers).
  - `buildChairTimeline` (continuous multi-hour booking spans, slot occupancy, unknown-until-ready).
  - `summarizeCalendarDay` (per-day counts & holiday status).
- **Views & Dialogs**: `CalendarToolbar.tsx`, `CalendarLegend.tsx`, `CalendarDayView.tsx`, `CalendarWeekView.tsx`, `CalendarMonthView.tsx`, `CalendarAgendaView.tsx`, `CalendarBlockDialog.tsx`, and shared `AppointmentDetailDrawer.tsx`.
