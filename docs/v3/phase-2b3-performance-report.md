# Phase 2B.3 Performance Report

Comparison between Phase 2B.2 baseline (`240f06d`) and Phase 2B.3 (`vite build`, Vite 8.3.0):

| Chunk | Phase 2B.2 (raw / gzip) | Phase 2B.3 (raw / gzip) | Delta (raw / gzip) |
|---|---|---|---|
| Public app (`index-*.js`) | `767.10 kB` / `223.11 kB` | `767.34 kB` / `223.18 kB` | `+0.24 kB` / `+0.07 kB` |
| Global stylesheet (`index-*.css`) | `164.05 kB` / `24.75 kB` | `164.38 kB` / `24.79 kB` | `+0.33 kB` / `+0.04 kB` |
| `ExpressBookingPage` | `88.05 kB` / `20.29 kB` | `92.83 kB` / `21.65 kB` | `+4.78 kB` / `+1.36 kB` |
| `AdminDashboard` (initial Studio OS) | `174.94 kB` / `43.92 kB` | `175.63 kB` / `44.10 kB` | `+0.69 kB` / `+0.18 kB` |
| `ServicesModule` (lazy chunk) | `37.50 kB` / `10.88 kB` | `54.32 kB` / `14.52 kB` | `+16.82 kB` / `+3.64 kB` |

## Notes
- Zero new npm dependencies were introduced.
- Lazy-loading boundaries for `ServicesModule`, `AppointmentsModule`, `LiveCalendarModule`, `CustomersModule`, `AdminReportsTab`, and `AdminSettingsTab` remain intact.
- Public catalogue visibility refresh is throttled to a 15-second cooldown inside the single shared Realtime listener (no duplicate subscriptions, no unnecessary full reloads on unrelated events).
