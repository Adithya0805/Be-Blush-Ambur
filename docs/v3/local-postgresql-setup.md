# Local PostgreSQL Setup & Discovery

## Discovered Existing Local Installation
- **Path**: `C:\Program Files\PostgreSQL\19\bin\psql.exe` (not on default `PATH`)
- **Version**: `psql (PostgreSQL) 19.0`
- **Service**: `postgresql-x64-19` (`Running`, `Automatic`)
- **Port**: `127.0.0.1:5432` (`TcpTestSucceeded: True`)
- **Measured memory**: **`88.73 MB`** total WorkingSet across 9 `postgres` processes

## Verified Official PostgreSQL 17 Package (Alternative)
- `winget` ID: `PostgreSQL.PostgreSQL.17`
- Version: `17.12-4` (released `2026-12-10`)
- Installer URL: `https://get.enterprisedb.com/postgresql/postgresql-17.12-4-windows-x64.exe`
- SHA256: `26f260324a9e78330f8d7b2d5cac2e2aab32c6662cf38a9f11bb78f1e20315e2`
- Note: Not installed because PostgreSQL 19 is already running locally using only `88.73 MB` RAM.

## Next Step (Requires User Credentials)
To run the 15 isolated database tests safely in `beblush_studio_test` without committing credentials:
1. User creates/confirms local database `beblush_studio_test` on `127.0.0.1:5432` (PostgreSQL 19) using their secure password (or approves installing PostgreSQL 17 under `D:\PostgreSQL` on another port).
2. Set `PGHOST=127.0.0.1`, `PGPORT=5432`, `PGDATABASE=beblush_studio_test`, `PGUSER=postgres`, and `PGPASSWORD` securely in the local shell only (never commit).
3. Apply:
   - `docs/v3/sql/local-test/01_supabase_shim.sql`
   - `supabase/migrations/001`–`012`
   - `docs/v3/sql/local-test/02_catalogue_publish_contracts.sql`
   - `docs/v3/sql/admin_publish_catalogue_changes.proposal.sql`
   - `docs/v3/sql/local-test/03_create_booking_request_v2.sql`
   - `docs/v3/sql/local-test/04_admin_reschedule_booking.sql`
