# BE BLUSH 2.0 — Phase 3.3 Final Backup & Cutover Preparation

- **Date**: 2026-12-18
- **Branch**: `feat/beblush-v2-express-booking`
- **Target**: Existing Be-Blush-Ambur Supabase Project (PostgreSQL 17) + Vercel Production

---

## 1. Backup Status & Exact Local Command Procedure
- **Current Backup Status**: **PENDING OWNER EXECUTION** (`pg_dump (PostgreSQL) 19.0` and `pg_restore (PostgreSQL) 19.0` are installed at `C:\Program Files\PostgreSQL\19\bin\`, compatible with PostgreSQL 17, but `SUPABASE_DB_URL` is not configured in this session).
- **Private Backup Directory (Outside Repository)**: `C:\Users\ADMIN\beblush-backups\` (never inside `d:\Be-Blush-Ambur-main`).

### Exact PowerShell Backup & Verification Commands (Run Locally by Owner)
1. Get the **Session Pooler** (or Direct) connection URI from **Supabase Dashboard -> Project Settings -> Database -> Connection string (URI)** and set it only in your current PowerShell session (never paste in chat, logs, or files):
   ```powershell
   New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\beblush-backups" | Out-Null
   $env:PGPASSWORD = "<your-db-password>"
   $DB_URI = "postgresql://postgres.<project-ref>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require"
   $STAMP = Get-Date -Format "yyyyMMdd_HHmmss"
   $DUMP_FILE = "$env:USERPROFILE\beblush-backups\beblush_prod_$STAMP.dump"
   ```
2. Create a complete logical backup (covering `public`, `auth`, `storage` metadata, schemas, functions, RLS policies, and grants):
   ```powershell
   & "C:\Program Files\PostgreSQL\19\bin\pg_dump.exe" `
     --dbname="$DB_URI" `
     --format=custom `
     --no-owner `
     --no-privileges `
     --schema=public --schema=auth --schema=storage `
     --file="$DUMP_FILE"
   Write-Output "pg_dump exit code: $LASTEXITCODE"
   ```
3. Verify archive readability (note: a readable archive proves archive integrity, **not** a tested restoration):
   ```powershell
   & "C:\Program Files\PostgreSQL\19\bin\pg_restore.exe" --list "$DUMP_FILE" | Select-String -Pattern "TABLE DATA|FUNCTION|POLICY|TRIGGER"
   ```
4. **Separate Storage Object Backup**: `pg_dump --schema=storage` backs up Storage bucket/object *metadata* only, **not** the binary image files in Storage buckets (e.g. gallery images). Download the gallery bucket files separately via Supabase Dashboard -> Storage (`gallery` bucket) into `$env:USERPROFILE\beblush-backups\storage_gallery_$STAMP\` before cutover.

### Recovery Procedure
1. **Database Recovery (to a fresh/empty PostgreSQL 17+ or reset DB)**:
   ```powershell
   & "C:\Program Files\PostgreSQL\19\bin\pg_restore.exe" `
     --dbname="$DB_URI" `
     --clean --if-exists --no-owner --no-privileges `
     "$DUMP_FILE"
   ```
2. **Forward-Fix / Partial Rollback (Without Restoring Insecure `anon` Grants)**:
   - Revert Vercel production deployment to commit `ccec7e8` if frontend/API rollback is needed.
   - Never restore `anon` `EXECUTE` on `create_booking_request`, `lookup_booking_pass`, `reschedule_booking_pass`, or `cancel_booking_pass` as a routine rollback.

---

## 2. Final Migration Preflight (`009` -> `010` -> `011` -> `012`)
- **Refreshed Public Baseline (Read-Only REST)**: `services` = `114` published, `categories` = `8`, `gallery` = `9` published.
- **Do NOT rerun `001`–`008`**.
- **Ordered Execution**:
  1. `supabase/migrations/009_phase1_booking_engine_hardening.sql` (drops 8/9-arg `create_booking_request`, creates 11-arg + `booking_idempotency` + `api_rate_limits` + `check_rate_limit()`, revokes `anon` on pass RPCs).
  2. `supabase/migrations/010_phase2_1_review_fixes.sql` (rate-limit cleanup, `salon`/`bridal` chair enforcement, fresh status on idempotency hit, expired-hold rejection, `waitlist.service_ids`).
  3. `supabase/migrations/011_phase3_tx_cleanup_and_compat.sql` (`release_expired_holds()` with `FOR UPDATE SKIP LOCKED` on `public.bookings` to prevent deadlocks with concurrent `admin_confirm_booking` / `create_booking_request`).
  4. `supabase/migrations/012_phase3_4_idempotency_lock_order.sql` (enforces consistent `public.bookings -> public.booking_slots` lock ordering in `create_booking_request` idempotency recovery and inline expired-hold cleanup).

---

## 3. Vercel Readiness & Maintenance Window
- **Required Vercel Production Env Vars** (verify in Vercel Dashboard -> Project -> Settings -> Environment Variables):
  - `VITE_SUPABASE_URL` (browser)
  - `VITE_SUPABASE_ANON_KEY` (browser)
  - `SUPABASE_SERVICE_ROLE_KEY` (**Server-only, NO `VITE_` prefix** — required by `api/book-slot.ts` and `api/booking-pass.ts`)
- **Expected Maintenance Window**: `< 2 minutes` coordinated cutover:
  1. Verify owner backup (`pg_dump` exit 0 + `pg_restore --list` + Storage bucket download).
  2. Apply `009`, `010`, `011` in Supabase SQL Editor.
  3. Immediately merge `feat/beblush-v2-express-booking` -> `main` (or deploy Vercel Production) so `/api/booking-pass` and 11-arg `/api/book-slot` go live together.
  4. Old cached browser tabs calling `anon.rpc('lookup_booking_pass')` will see permission denied until refreshed.
