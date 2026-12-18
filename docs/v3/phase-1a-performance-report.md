# Studio OS Phase 1A — Performance & Bundle Report

Comparison of `vite build` output against the verified production baseline (`d107928`):

| Asset / Chunk | Baseline (`d107928`) | Phase 1A (`feat/beblush-v3-studio-os`) | Delta |
|---|---|---|---|
| `dist/assets/index-*.js` (public initial JS) | `770.11 kB` (`223.60 kB` gzip) | `770.17 kB` (`223.63 kB` gzip) | `+0.06 kB` raw (`+0.03 kB` gzip) |
| `dist/assets/ExpressBookingPage-*.js` | `88.49 kB` (`20.51 kB` gzip) | `88.14 kB` (`20.35 kB` gzip) | `-0.35 kB` raw (`-0.16 kB` gzip) |
| `dist/assets/AdminDashboard-*.js` (lazy-loaded `#admin`) | `233.62 kB` (`46.74 kB` gzip) | `265.37 kB` (`54.88 kB` gzip) | `+31.75 kB` raw (`+8.14 kB` gzip) |
| `dist/assets/AdminDashboard-*.css` | — | `0.81 kB` (`0.46 kB` gzip) | `+0.81 kB` raw |

## Performance Notes
- **Public Homepage Protection**: `StudioOsApp`, `studio-os.css`, and the `Inter` webfont are loaded only when `#admin` is mounted, keeping public homepage initial JS virtually unchanged (`+0.03 kB` gzip).
- **Zero Unnecessary Dependencies**: Built exclusively with existing React, TypeScript, Tailwind CSS, and `lucide-react`.
