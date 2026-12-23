# Local Database Infrastructure Assessment

## Measured Host Specs (Windows)
- **RAM**: `7.88 GB` total / **`1.31 GB` free**
- **Disk**: `C:` `18.64 GB` free (`78.42 GB` used) | `D:` `137.58 GB` free (`3.23 GB` used)
- **WSL**: Not installed (stub `wsl.exe` only)
- **Installed DB/container tools**: None (`psql`, `postgres`, `supabase`, and `docker` are absent). Only `winget.exe` is available.

## Recommendation (No Software Installed Without Approval)
1. **Do NOT install Docker Desktop + full local Supabase stack** on this host: `1.31 GB` free RAM cannot reliably host WSL2 + Docker + ~10 Supabase containers alongside Node/Vite/Playwright.
2. **Option A (Recommended Lightweight Local Path)**: Install native Windows PostgreSQL 16 onto `D:\PostgreSQL` via `winget install PostgreSQL.PostgreSQL.16` (~250 MB RAM, no VM overhead), then run:
   - [01_supabase_shim.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/01_supabase_shim.sql)
   - `supabase/migrations/001`–`012`
   - [02_catalogue_publish_contracts.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/02_catalogue_publish_contracts.sql) + [admin_publish_catalogue_changes.proposal.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/admin_publish_catalogue_changes.proposal.sql)
   - [03_create_booking_request_v2.sql](file:///d:/Be-Blush-Ambur-main/docs/v3/sql/local-test/03_create_booking_request_v2.sql)
3. **Option B (Full Supabase Fidelity, Zero Local RAM)**: Provision a dedicated free **Supabase staging project** (strictly isolated from production) to test PostgREST, GoTrue JWT claims, RLS, and Realtime together.

## Limitation
- Native PostgreSQL (`Option A`) validates SQL transactions, row locking, advisory locks, constraints, and RLS logic cleanly, but does not emulate PostgREST HTTP mapping or Realtime WebSockets.
- **Production Supabase is never an acceptable destructive test target.**
