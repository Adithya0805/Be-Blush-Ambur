# Production Backup & Recovery Runbook — BE BLUSH Studio OS

**Status:** Procedure prepared — **DO NOT execute against production until separately approved.**  
**Scope:** Application-level backup (`public`, `storage` metadata, `supabase_migrations`, `auth` export guidance, roles/grants/policies) + separate Supabase Storage binary object mirror (`gallery` bucket).

> [!CAUTION]
> **Data Handling Rule:** Never commit, email unencrypted, or upload production database dumps, customer PII, `auth` exports, or storage backups to any public GitHub repository or GitHub Actions artifact. Store backups exclusively on **verified encrypted storage** with restricted access and documented retention.

---

## 1. Verify Encrypted Backup Storage First

Before taking any backup:
1. Confirm the target backup directory resides on an **encrypted volume** (e.g. BitLocker-enabled drive on Windows — verify via `Get-BitLockerVolume` — or encrypted cloud bucket with server-side encryption enabled).
2. Confirm available disk space exceeds **3×** the expected compressed dump + Storage bucket size.
3. Restrict OS directory permissions strictly to the operator account.
4. Confirm the directory is completely **outside** the Git repository (`D:\PrivateBackups\...`, never inside `D:\Be-Blush-Ambur-main`).

## 2. Pre-Backup Identity Verification

Use the direct connection string or session pooler (**not** transaction-mode pooler on port `6543`). Supply `$env:PROD_DB_URL` securely at runtime; never echo, log, or save it in files.

```powershell
$ErrorActionPreference = "Stop"

psql "$env:PROD_DB_URL" -v ON_ERROR_STOP=1 -c "
  SELECT current_database(),
         inet_server_addr(),
         inet_server_port(),
         version(),
         current_setting('server_encoding');
"
if ($LASTEXITCODE -ne 0) { throw "Pre-backup identity check failed." }
```

Verify:
- `version()` reports **PostgreSQL 17.x**.
- `server_encoding` is `UTF8`.
- Host and database match the approved production Supabase project dashboard.
- Abort immediately on any mismatch.

## 3. Compatible `pg_dump` / `pg_restore` Versions

- Use `pg_dump` and `pg_restore` **major version >= production server major version** (`17.x` or newer). Never dump PostgreSQL 17 with an older major version.
- Verify versions:
  ```powershell
  pg_dump --version
  if ($LASTEXITCODE -ne 0) { throw "pg_dump missing." }
  pg_restore --version
  if ($LASTEXITCODE -ne 0) { throw "pg_restore missing." }
  ```
- Do **not** modify the user's existing PostgreSQL installation on port `5432`.

## 4. Backup Scope: Full vs Application-Only

> **Important Distinction:** Dumping only `--schema=public --schema=storage --schema=supabase_migrations` with `--no-owner --no-privileges` produces an **application-only dump** — it does **not** preserve `auth.users`, custom roles, `GRANT`/`REVOKE` privileges, or binary Storage files. To achieve full recoverability, capture all components below and verify the exit code immediately after **every** command.

```powershell
$ErrorActionPreference = "Stop"
$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$BackupDir = "D:\PrivateBackups\beblush-$Stamp"   # Verified encrypted volume outside Git!
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

# 1. Application + storage metadata + migration ledger (WITH privileges & policies; omit --no-privileges!)
pg_dump --dbname="$env:PROD_DB_URL" `
  --format=custom --compress=9 --no-owner `
  --schema=public --schema=storage --schema=supabase_migrations `
  --file="$BackupDir\beblush-app-and-grants-$Stamp.dump"
if ($LASTEXITCODE -ne 0) { throw "pg_dump app dump failed (exit $LASTEXITCODE)." }

# 2. Plain-SQL schema + RLS policies + grants snapshot for review/diff
pg_dump --dbname="$env:PROD_DB_URL" `
  --schema-only --no-owner `
  --schema=public --schema=storage --schema=supabase_migrations `
  --file="$BackupDir\beblush-schema-policies-$Stamp.sql"
if ($LASTEXITCODE -ne 0) { throw "pg_dump schema-only snapshot failed (exit $LASTEXITCODE)." }

# 3. Roles & grants inventory (non-secret DDL audit; note Supabase-managed roles exist on target)
psql "$env:PROD_DB_URL" -v ON_ERROR_STOP=1 -c "
  SELECT rolname, rolsuper, rolcanlogin, rolbypassrls
  FROM pg_roles
  WHERE rolname IN ('anon','authenticated','service_role','authenticator','supabase_admin','postgres')
  ORDER BY rolname;
  SELECT table_schema, table_name, grantee, privilege_type
  FROM information_schema.role_table_grants
  WHERE table_schema = 'public' AND grantee IN ('PUBLIC','anon','authenticated','service_role')
  ORDER BY table_name, grantee, privilege_type;
  SELECT schemaname, tablename, policyname, cmd, roles, qual, with_check
  FROM pg_policies
  WHERE schemaname IN ('public','storage')
  ORDER BY schemaname, tablename, policyname;
" > "$BackupDir\roles-grants-policies.txt"
if ($LASTEXITCODE -ne 0) { throw "Roles/grants/policies export failed (exit $LASTEXITCODE)." }

# 4. Auth data backup (required for full restore; contains sensitive PII — encrypted storage only!)
# If your Supabase plan provides dashboard backups/PITR, prefer those for managed `auth` schema.
# Otherwise dump `auth.users` / `auth.identities` (or full auth schema data) explicitly:
pg_dump --dbname="$env:PROD_DB_URL" `
  --format=custom --compress=9 --data-only `
  --schema=auth `
  --file="$BackupDir\beblush-auth-data-$Stamp.dump"
if ($LASTEXITCODE -ne 0) { throw "pg_dump auth data backup failed (exit $LASTEXITCODE)." }

# 5. Timestamped baseline counts (use a single repeatable-read snapshot for consistency)
psql "$env:PROD_DB_URL" -v ON_ERROR_STOP=1 -c "
  BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
  SELECT now() AT TIME ZONE 'UTC' AS snapshot_utc;
  SELECT 'services' AS tbl, count(*) FROM public.services
  UNION ALL SELECT 'categories', count(*) FROM public.categories
  UNION ALL SELECT 'bookings', count(*) FROM public.bookings
  UNION ALL SELECT 'booking_slots', count(*) FROM public.booking_slots
  UNION ALL SELECT 'booking_idempotency', count(*) FROM public.booking_idempotency
  UNION ALL SELECT 'admins', count(*) FROM public.admins
  UNION ALL SELECT 'auth.users', count(*) FROM auth.users
  UNION ALL SELECT 'storage.buckets', count(*) FROM storage.buckets
  UNION ALL SELECT 'storage.objects', count(*) FROM storage.objects;
  COMMIT;
" > "$BackupDir\baseline-counts.txt"
if ($LASTEXITCODE -ne 0) { throw "Baseline count export failed (exit $LASTEXITCODE)." }
```

> If step 4 (`auth` data) is intentionally skipped for an **application-only** rehearsal, explicitly label the backup archive as **`APPLICATION-ONLY (no auth.users / no binary storage objects)`** and ensure managed Supabase backups / PITR cover `auth`.

## 5. Backup Integrity & SHA-256 Verification

```powershell
$ErrorActionPreference = "Stop"

foreach ($Archive in @(
  "$BackupDir\beblush-app-and-grants-$Stamp.dump",
  "$BackupDir\beblush-auth-data-$Stamp.dump"
)) {
  if (-not (Test-Path $Archive) -or (Get-Item $Archive).Length -eq 0) {
    throw "Backup file missing or empty: $Archive"
  }
  pg_restore --list $Archive | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "pg_restore --list failed for $Archive (exit $LASTEXITCODE)." }
}

$HashFile = "$BackupDir\checksums.sha256"
Remove-Item $HashFile -ErrorAction SilentlyContinue
Get-ChildItem $BackupDir -File | Where-Object { $_.Name -ne "checksums.sha256" } | ForEach-Object {
  Get-FileHash $_.FullName -Algorithm SHA256 | Format-List | Out-File -Append $HashFile
}
if ($LASTEXITCODE -ne 0) { throw "Checksum generation failed." }
```

## 6. Prepare Private Scratch Database Before Restoration

Before restoring into a **private isolated scratch database** (never production, never port `5432`):

1. Verify scratch target identity (`current_database()`, loopback/private host, port != `5432`, host != production).
2. Create an empty scratch DB (`beblush_restore_rehearsal_<stamp>`).
3. Prepare required **Supabase roles, schemas, and extensions** first (if restoring into vanilla PostgreSQL instead of a Supabase-managed scratch project):
   - Roles: `anon`, `authenticated`, `service_role` (with `NOLOGIN`/`NOINHERIT` as appropriate), `supabase_admin` if referenced.
   - Schemas: `auth`, `storage`, `extensions`, `supabase_migrations`.
   - Extensions: `pgcrypto`, `uuid-ossp` (or any extensions reported in production `SELECT extname FROM pg_extension;`).
   - Minimal `auth.users` / `auth.uid()` compatibility definitions if restoring `auth` data is omitted for an application-only test.
4. Restore with strict error handling:
   ```powershell
   $ErrorActionPreference = "Stop"
   pg_restore --dbname="$env:SCRATCH_DB_URL" --no-owner --exit-on-error `
     "$BackupDir\beblush-app-and-grants-$Stamp.dump"
   if ($LASTEXITCODE -ne 0) { throw "pg_restore app dump failed (exit $LASTEXITCODE)." }
   ```
   (For a full Supabase-compatible scratch project, restore `beblush-auth-data-$Stamp.dump` using `--data-only --disable-triggers` **only** into an empty scratch project — never over live `auth` tables — and document any platform-managed role/extension warnings explicitly.)

## 7. Post-Restore Validation (Accounting for Concurrent Production Writes)

Because a live production database may accept bookings during the backup window:
- **Compare restored counts against the exact `baseline-counts.txt` captured at the dump snapshot time** — **not** against a later live production query!
- Better yet, take the backup during a brief **low-traffic window** (or record the exact `snapshot_utc` timestamp and compare live deltas explicitly: e.g. `live_count - baseline_count` matches rows with `created_at > snapshot_utc`).
- Verify:
  1. **Constraints:** Zero unvalidated constraints (`SELECT conname, conrelid::regclass FROM pg_constraint WHERE connamespace='public'::regnamespace AND NOT convalidated;`).
  2. **RLS & policies:** Confirm `relrowsecurity = true` and policy count matches `roles-grants-policies.txt`.
  3. **Grants matrix:** Confirm `create_booking_request` / `create_booking_request_v2` are `service_role`-only (`anon`/`authenticated` denied).
  4. **Tamil UTF-8 & INR `₹`:** Confirm `encode(convert_to(price_label, 'UTF8'), 'hex')` preserves `e282b9...` for `₹` and Tamil `name_ta` strings round-trip identically.
  5. **Migration ledger:** Confirm `supabase_migrations.schema_migrations` lists `001`–`012`.
  6. **Historical booking integrity:** Confirm `bookings` retains exact `price_inr`, `price_label`, `estimated_minutes`, `slot_count`, and `reference_code`.
- Drop the scratch database after recording verification results; retain only encrypted backup archives per policy.

## 8. Separate Handling of Actual Storage Objects

`pg_dump --schema=storage` backs up **metadata only** (`storage.buckets`, `storage.objects` rows, policies) — it does **not** back up binary files (e.g. `gallery` photos).

1. Mirror the `gallery` bucket via the Supabase Storage API or S3-compatible endpoint using restricted temporary credentials into `$BackupDir\storage-gallery\`, checking exit codes after every download batch.
2. Compare object count and total bytes against:
   ```sql
   SELECT bucket_id, count(*) AS objects,
          sum(coalesce((metadata->>'size')::bigint, 0)) AS total_bytes
   FROM storage.objects
   GROUP BY bucket_id;
   ```
3. Append SHA-256 hashes of all downloaded objects to `checksums.sha256`.
4. During disaster recovery, re-upload files preserving exact bucket ID (`gallery`) and object paths before verifying public URLs.

## 9. Approval & Rollback Gate

- Both the backup **and** the private scratch restoration rehearsal must pass before applying any production migration (`013`–`016`).
- On hosted Supabase plans with PITR / daily backups, verify dashboard backup status alongside this portable encrypted archive.
