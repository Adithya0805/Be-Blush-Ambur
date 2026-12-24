# Studio OS Phase 2A — Performance & Bundle Report

Comparison of `vite build` output against Phase 1D (`fcbba89`):

| Asset / Chunk | Phase 1D | Phase 2A | Delta |
|---|---|---|---|
| `dist/assets/index-*.js` (public initial JS) | `770.25 kB` (`223.67 kB` gzip) | `770.23 kB` (`223.66 kB` gzip) | `-0.02 kB` raw (`-0.01 kB` gzip) |
| `dist/assets/ExpressBookingPage-*.js` | `88.01 kB` (`20.27 kB` gzip) | `88.22 kB` (`20.41 kB` gzip) | `+0.21 kB` raw (`+0.14 kB` gzip) |
| `dist/assets/AdminDashboard-*.js` (initial `#admin` shell + Overview) | `172.04 kB` (`43.41 kB` gzip) | `171.46 kB` (`42.92 kB` gzip) | `-0.58 kB` raw (`-0.49 kB` gzip) |
| `dist/assets/CustomersModule-*.js` (lazy-loaded) | — | `39.54 kB` (`10.38 kB` gzip) | `+39.54 kB` lazy chunk |

## Performance Notes
- `CustomersModule` is independently lazy-loaded (`10.38 kB` gzip) and reuses `AppointmentDetailDrawer` and `WalkInBookingModal`.
- Saved customer profiles use bounded 25-row server pagination (`fetchAdminCustomersPage`) and bounded 180-day booking history (`fetchAdminBookingsByDateRange`), avoiding unbounded full-database reads.
- Public homepage initial JS (`index-*.js`) had zero regression (`-0.01 kB` gzip).
