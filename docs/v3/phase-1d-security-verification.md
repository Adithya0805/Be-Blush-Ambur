# Studio OS Phase 1D — Security & Safety Verification

1. **Unsafe Rescheduling Disabled**: All active Studio OS reschedule triggers (`AppointmentActionMenu`, `AppointmentDetailDrawer`, `LiveCalendarModule`) are disabled until the atomic PostgreSQL RPC (`docs/v3/atomic-reschedule-proposal.md`) is approved and deployed.
2. **Completion Time Safeguard**: `canCompleteBooking(booking, todayStr, nowMs)` and `useAdminActions.handleCompleteBooking` prevent completing appointments before their scheduled IST end time across Overview, Appointments, and Calendar.
3. **Unknown Slot Protection**: `buildChairTimeline` renders `'unknown'` until both `bookingsReady` and `locksReady` succeed, preventing quick-booking on unverified slots.
4. **CSV Export Hardening**: `AppointmentsModule` disables export while `loading` or `error` is active; `buildAppointmentsCsv` labels current-page exports honestly, escapes formulas, and omits phone numbers by default.
5. **Database & Deployment Boundaries**: Migrations `001`–`012` untouched; zero `service_role` keys in client code.
