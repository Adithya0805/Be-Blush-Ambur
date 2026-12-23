# Phase 2B.4 Performance Report

Comparison across Phase 2B.2 (`240f06d`), Phase 2B.3 (`d33f68c`), and Phase 2B.4 (`vite build`):

| Chunk | Phase 2B.2 (`240f06d`) | Phase 2B.3 (`d33f68c`) | Phase 2B.4 (raw / gzip) |
|---|---|---|---|
| Public app (`index-*.js`) | `767.10 kB` / `223.11 kB` | `767.34 kB` / `223.18 kB` | `768.82 kB` / `223.67 kB` |
| Global stylesheet (`index-*.css`) | `164.05 kB` / `24.75 kB` | `164.38 kB` / `24.79 kB` | `164.38 kB` / `24.79 kB` |
| `ExpressBookingPage` | `88.05 kB` / `20.29 kB` | `92.83 kB` / `21.65 kB` | `95.34 kB` / `22.14 kB` |
| `AdminDashboard` (initial Studio OS) | `174.94 kB` / `43.92 kB` | `175.63 kB` / `44.10 kB` | `175.62 kB` / `44.08 kB` |
| `ServicesModule` (lazy chunk) | `37.50 kB` / `10.88 kB` | `54.32 kB` / `14.52 kB` | `56.36 kB` / `15.07 kB` |

## Request & Render Optimizations
- Added `inFlightPublicRefresh` coalescing and monotonic `publicFetchTicket` in `src/lib/servicesCatalog.ts` to eliminate overlapping authoritative refreshes and prevent stale out-of-order overwrites.
- Visibility-aware refresh remains throttled to a 15-second cooldown inside the single shared Realtime listener.
- Zero new npm dependencies; lazy-loading boundaries for `ServicesModule` and sibling Studio OS modules are fully preserved.
