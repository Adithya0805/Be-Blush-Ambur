# BE BLUSH 2.0 — Final Controlled Production Release Status

- **Date**: 2026-12-18
- **Branch**: `feat/beblush-v2-express-booking`
- **Target Supabase Project**: `Be-Blush-Ambur` (`tbhnmjjxmhkspsxvuwcc`)
- **Target Vercel Project**: `be-blush-ambur`

## 1. Verified Backup Evidence
- **File**: `C:\Users\ADMIN\beblush-backups\beblush_prod_20261218_132150.dump`
- **Size**: `580,293` bytes
- **SHA-256**: `A10DED02429EC5589046E55A2920C9FA6F716703942BB57C0C9FEF9E2E4EC1CD`
- **`pg_restore --list` Coverage Verified**: `auth`, `storage`, `public` schemas; `auth.users`, `admins`, `bookings`, `booking_slots`, `categories`, `customers`, `services`, `site_settings`, `storage.buckets`, `storage.objects`; `create_booking_request` function; RLS policies across all tables. (Actual restoration has not been tested.)

## 2. Concurrency Fix Added (`012_phase3_4_idempotency_lock_order.sql`)
- `create_booking_request` now locks `public.bookings` (`FOR UPDATE` in idempotency recovery; `FOR UPDATE SKIP LOCKED` in inline expired-hold cleanup) **before** touching `public.booking_slots`, matching `admin_confirm_booking`, `reschedule_booking_pass`, `cancel_booking_pass`, and `release_expired_holds()`.

## 3. Execution Gate (Blocked on Session Credentials)
- **Migrations `009`–`012` on `tbhnmjjxmhkspsxvuwcc`**: **NOT EXECUTED** (`psql` and `SUPABASE_DB_URL` are not present in this shell).
- **Vercel Preview / Production Deployment on `be-blush-ambur`**: **NOT EXECUTED** (`vercel` CLI and `VERCEL_TOKEN` are not configured in this shell).
- **Controlled Synthetic Booking Test**: **BLOCKED** pending execution of `009`–`012` and Vercel preview/production deployment.
