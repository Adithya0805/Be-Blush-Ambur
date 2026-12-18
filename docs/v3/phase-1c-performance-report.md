# Studio OS Phase 1C — Performance & Bundle Report

Comparison of `vite build` output against Phase 1B (`2b472ba`):

| Asset / Chunk | Phase 1B | Phase 1C | Delta |
|---|---|---|---|
| `dist/assets/index-*.js` (public initial JS) | `770.17 kB` (`223.63 kB` gzip) | `770.28 kB` (`223.70 kB` gzip) | `+0.11 kB` raw (`+0.07 kB` gzip) |
| `dist/assets/ExpressBookingPage-*.js` | `87.83 kB` (`20.17 kB` gzip) | `87.89 kB` (`20.19 kB` gzip) | `+0.06 kB` raw (`+0.02 kB` gzip) |
| `dist/assets/AdminDashboard-*.js` (initial `#admin` shell + Overview) | `312.94 kB` (`65.44 kB` gzip) | `168.60 kB` (`42.27 kB` gzip) | **`-144.34 kB` raw (`-23.17 kB` gzip)** |
| `dist/assets/AppointmentsModule-*.js` (lazy-loaded) | — | `40.19 kB` (`10.51 kB` gzip) | `+40.19 kB` lazy chunk |

## Performance Notes
- Code-splitting `AppointmentsModule` and secondary admin tabs (`AdminCalendarTab`, `AdminCustomersTab`, `AdminServicesTab`, `AdminReportsTab`, `AdminSettingsTab`) via `React.lazy` cut the initial `#admin` chunk by **35.4% gzip** (`65.44 kB` → `42.27 kB`).
- Public homepage initial JS stays effectively unchanged (`+0.07 kB` gzip).
- No external table or charting libraries added; server-backed `.range(from, to)` pagination keeps DOM row count bounded to 25 rows/page.
