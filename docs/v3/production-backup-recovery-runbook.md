# Production Backup & Recovery Runbook — BE BLUSH Studio OS

**Status:** Procedure prepared — **DO NOT execute against production until separately approved.**  
**Scope:** Hosted Supabase production database (`PostgreSQL 17`) + Supabase Storage (`gallery` bucket).

> [!CAUTION]
> **Data Handling Rule:** Never commit, email unencrypted, or upload production database dumps, customer PII, or storage exports to any public GitHub repository or GitHub Actions artifact. Store backups exclusively in encrypted private local/cloud storage with restricted access and documented retention.

---

## 1. Pre-Backup Identity Verification

Before dumping anything, verify you are connected to the intended **production** Supabase database (direct connection string or session pooler — **not** transaction-mode pooler on port `6543`):

1. Read the connection URL from a secure password manager or temporary shell variable (`$env:PROD_DB_URL` — never echoed or committed).
2. Confirm identity using `psql`:
   ```sql
   SELECT current_database(),
          inet_server_addr(),
          inet_server_port(),
          version(),
          current_setting('server_encoding');
   ```
3. Verify:
   - `version()` reports **PostgreSQL 17.x**.
   - `server_encoding` is `UTF8`.
   - Known non-PII row counts match the production Supabase dashboard (`services`, `categories`, `bookings`, `booking_slots`, `booking_idempotency`).
   - Stop immediately if any value does not match.

## 2. Compatible `pg_dump` / `pg_restore` Versions

- Use `pg_dump` and `pg_restore` **major version >= production server major version** (i.e. **PostgreSQL 17 or newer** — e.g. `17.x` or the installed `19.x` client tools). Never dump PG 17 with an older major version (e.g. PG 15/16).
- Check versions before executing:
  ```powershell
  pg_dump --version
  pg_restore --version
  ```
- Remember: the user's laptop already has a separate PostgreSQL 19 installation on port `5432`; do **not** modify that instance.

## 3. Execute Full Schema + Data Backup (When Approved)

Dump in PostgreSQL custom format (`-Fc`) with compression, covering all application and required Supabase metadata schemas:

```powershell
# $env:PROD_DB_URL must be supplied securely at runtime; do NOT persist in files.
$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$BackupDir = "D:\PrivateBackups\beblush-$Stamp"   # Private encrypted volume, outside Git repo!
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

# 1. Full custom-format dump (public + storage metadata + supabase_migrations)
pg_dump --dbname="$env:PROD_DB_URL" `
  --format=custom --compress=9 --no-owner --no-privileges `
  --schema=public --schema=storage --schema=supabase_migrations `
  --file="$BackupDir\beblush-prod-$Stamp.dump"

# 2. Separate plain-SQL schema-only snapshot for rapid diff/audit
pg_dump --dbname="$env:PROD_DB_URL" `
  --schema-only --no-owner `
  --schema=public --schema=storage --schema=supabase_migrations `
  --file="$BackupDir\beblush-schema-$Stamp.sql"

# 3. Record auth.users count & non-PII baseline counts (no raw emails/phones exported to Git)
psql "$env:PROD_DB_URL" -v ON_ERROR_STOP=1 -c "
  SELECT 'services' AS tbl, count(*) FROM public.services
  UNION ALL SELECT 'categories', count(*) FROM public.categories
  UNION ALL SELECT 'bookings', count(*) FROM public.bookings
  UNION ALL SELECT 'booking_slots', count(*) FROM public.booking_slots
  UNION ALL SELECT 'booking_idempotency', count(*) FROM public.booking_idempotency
  UNION ALL SELECT 'admins', count(*) FROM public.admins
  UNION ALL SELECT 'auth.users', count(*) FROM auth.users
  UNION ALL SELECT 'storage.objects', count(*) FROM storage.objects;
" > "$BackupDir\baseline-counts.txt"
```

> **Note on `auth` schema:** Supabase manages internal `auth` tables. Export `auth.users` separately only through an approved encrypted Supabase backup / PITR snapshot or explicit `pg_dump --schema=auth --data-only` if performing a full project migration, keeping strict encryption at rest. Never copy `auth` dumps to public systems.

## 4. Backup Integrity & SHA-256 Verification

```powershell
# Verify archive TOC reads cleanly with zero errors
pg_restore --list "$BackupDir\beblush-prod-$Stamp.dump" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "pg_restore --list failed; backup is corrupt." }

# Compute and save SHA-256 checksums
Get-FileHash "$BackupDir\beblush-prod-$Stamp.dump" -Algorithm SHA256 |
  Format-List | Out-File "$BackupDir\checksums.sha256"
Get-FileHash "$BackupDir\beblush-schema-$Stamp.sql" -Algorithm SHA256 |
  Format-List | Out-File -Append "$BackupDir\checksums.sha256"
```

Verify file size is non-trivial and matches expectations before proceeding.

## 5. Private Scratch-Database Restoration Rehearsal

Restore into a **private, isolated scratch database** (e.g. a local isolated PG 17/19 test DB on a non-production port such as `55432`, or a temporary private Supabase project) — **never** into production:

1. Confirm scratch target identity (`current_database()`, loopback/private host, port != `5432`, host != production).
2. Create empty scratch DB: `beblush_restore_rehearsal_<stamp>`.
3. Restore archive with strict error reporting:
   ```powershell
   pg_restore --dbname="$env:SCRATCH_DB_URL" --no-owner --no-privileges --exit-on-error `
     "$BackupDir\beblush-prod-$Stamp.dump"
   ```
4. Note any expected Supabase-managed extension/role warnings if restoring into vanilla PostgreSQL (document each one explicitly).

## 6. Post-Restore Validation Checklist

Run against the restored scratch database:

- **Exact row counts:** Compare `services`, `categories`, `bookings`, `booking_slots`, `booking_idempotency`, `admins`, `storage.buckets`, and `storage.objects` against `baseline-counts.txt`.
- **Constraint & index validation:**
  ```sql
  SELECT conname, conrelid::regclass, convalidated
  FROM pg_constraint
  WHERE connamespace = 'public'::regnamespace AND NOT convalidated;
  -- Expect 0 rows.
  ```
- **Schema & RLS presence:** Verify `relrowsecurity = true` on `services`, `categories`, `bookings`, `booking_slots`, `booking_idempotency`, `customers`, `admins`, `site_settings`, `offers`, `gallery`.
- **Tamil UTF-8 spot-check:** Query a Tamil `name_ta` row and `price_label` (`₹`) and verify `octet_length` / `encode(convert_to(price_label, 'UTF8'), 'hex')` shows intact UTF-8 (`e282b9...` for `₹`).
- **Migration ledger:** Confirm `supabase_migrations.schema_migrations` lists `001`–`012`.
- **Historical booking check:** Confirm existing `bookings` rows retain exact `price_inr`, `price_label`, `estimated_minutes`, `slot_count`, and `reference_code`.
- **Cleanup:** Drop the scratch database once validation is recorded, or keep encrypted backups strictly per retention policy (delete unencrypted temp copies securely).

## 7. Separate Handling of Actual Storage Objects

`pg_dump --schema=storage` backs up **metadata only** (`storage.buckets`, `storage.objects` rows, policies) — it does **not** back up the actual binary image files (e.g. `gallery` bucket photos).

1. Use the Supabase Storage API (or S3-compatible endpoint with restricted temporary credentials) to mirror the `gallery` bucket into `$BackupDir\storage-gallery\`.
2. Record object count + total byte size and compare against:
   ```sql
   SELECT bucket_id, count(*) AS objects,
          sum(coalesce((metadata->>'size')::bigint, 0)) AS total_bytes
   FROM storage.objects
   GROUP BY bucket_id;
   ```
3. Generate a SHA-256 manifest for downloaded object files and store alongside the encrypted DB archive (outside Git).
4. During disaster recovery, re-upload files preserving exact bucket ID (`gallery`) and object paths before validating image URLs.

## 8. Recovery Time / Approval Notes

- **Rollback via Supabase PITR / Dashboard Backup** is preferred for full-cluster emergencies if enabled on the plan; the verified `pg_dump` + Storage mirror above serves as the independent portable backup.
- Confirm the backup **and** restore rehearsal both pass before executing any production migration (`013`–`016`).
