# Studio OS Phase 1D — Performance & Bundle Report

Comparison of `vite build` output against Phase 1C (`6378c4c`):

| Asset / Chunk | Phase 1C | Phase 1D | Delta |
|---|---|---|---|
| `dist/assets/index-*.js` (public initial JS) | `770.28 kB` (`223.70 kB` gzip) | `770.25 kB` (`223.67 kB` gzip) | `-0.03 kB` raw (`-0.03 kB` gzip) |
| `dist/assets/ExpressBookingPage-*.js` | `87.89 kB` (`20.19 kB` gzip) | `88.01 kB` (`20.27 kB` gzip) | `+0.12 kB` raw (`+0.08 kB` gzip) |
| `dist/assets/AdminDashboard-*.js` (initial `#admin` shell + Overview) | `168.60 kB` (`42.27 kB` gzip) | `172.04 kB` (`43.41 kB` gzip) | `+3.44 kB` raw (`+1.14 kB` gzip) |
| `dist/assets/LiveCalendarModule-*.js` (lazy-loaded) | — | `31.33 kB` (`8.40 kB` gzip) | `+31.33 kB` lazy chunk |
| `dist/assets/AppointmentsModule-*.js` (lazy-loaded) | `40.19 kB` (`10.51 kB` gzip) | `23.74 kB` (`6.42 kB` gzip) + shared drawer `15.14 kB` (`4.40 kB` gzip) | Shared drawer extracted |

## Performance Notes
- `LiveCalendarModule` is independently lazy-loaded (`8.40 kB` gzip) and shares `AppointmentDetailDrawer` with `AppointmentsModule`.
- Queries remain strictly bounded to the active Day/Week/Month/Agenda date range via `fetchAdminBookingsByDateRange` and `fetchAdminSlotLocksByDateRange`.
- Public homepage initial JS (`index-*.js`) had zero regression (`-0.03 kB` gzip).
