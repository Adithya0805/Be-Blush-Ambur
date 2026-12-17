# BE BLUSH Security Specification (Supabase + Vercel)

## 1. Data Invariants
1. **Zero-PII Public Availability**: `booking_slots` exposes only anonymous slot occupancy (`date`, `time`, `chair`, `status`, `expires_at`) via public RLS. Customer names, phones, and notes never appear in public queries or Realtime broadcasts.
2. **Atomic Booking & 3-Hour Hold Expiry**: Customer bookings are created via a single `SECURITY DEFINER` PostgreSQL RPC function that validates studio hours, holidays, and blocked slots, computes prices from `services`, releases expired holds (`> 3 hours`), and inserts `bookings` + `booking_slots` atomically with `UNIQUE (date, time, chair)`.
3. **Pass Lookup**: Customers check their booking pass via a `SECURITY DEFINER` RPC requiring both `reference` and `phone`.
4. **Row Level Security**: Every table has RLS enabled. `anon` can read only published content and slot availability. Only authenticated users listed in `admins` can write.
5. **No Client-Side Service Role**: Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are exposed to the Vite bundle.
