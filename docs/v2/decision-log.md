# BE BLUSH 2.0 — Decision Log

| Date | ID | Decision | Rationale | Status |
| --- | --- | --- | --- | --- |
| 2026-12-18 | **DEC-01** | Execute Phase 0 & Phase 1 on `feat/beblush-v2-express-booking`. | Protects `main` and production DB. | **Active** |
| 2026-12-18 | **DEC-02** | Standardize on strict ceiling (`Math.ceil(totalMinutes / 60)`) and hard 360-minute online cap in both `bookingRules.ts` and migration `009`. | Eliminates 75m/135m slot mismatch and silent truncation above 6 hours. | **Implemented (Phase 1)** |
| 2026-12-18 | **DEC-03** | Use PostgreSQL `api_rate_limits` + `check_rate_limit()` for distributed rate limiting across Vercel serverless instances. | Avoids unreliable in-memory counters and avoids paid Redis/Upstash dependencies. | **Implemented (Phase 1)** |
| 2026-12-18 | **DEC-04** | Route `lookup_booking_pass`, `reschedule_booking_pass`, and `cancel_booking_pass` through `POST /api/booking-pass` and revoke direct `anon`/`authenticated` RPC access. | Stops automated reference enumeration and enforces distributed IP/reference throttling. | **Implemented (Phase 1)** |
| 2026-12-18 | **DEC-05** | Preserve historical `v_row.slot_count` in `reschedule_booking_pass` without re-checking current published status or new rounding. | Ensures bookings created under the legacy 15-min grace policy can still be rescheduled cleanly. | **Implemented (Phase 1)** |
| 2026-12-18 | **DEC-06** | Keep WhatsApp supported as an optional convenience in Phase 2 while Admin `Today` tab receives real-time booking holds automatically. | `subscribeAdminBookings` updates Admin Today without WhatsApp, but owner needs an open dashboard tab until push/email alerts exist. | **Verified (Phase 1)** |
| 2026-12-18 | **DEC-07** | Add non-throwing `release_expired_holds()` RPC in `011` invoked by `api/booking-pass.ts` on expiry. | PL/pgSQL `RAISE EXCEPTION` rolls back inline `DELETE`/`UPDATE` in `010`; separate RPC ensures expired-hold cleanup persists. | **Implemented (Phase 3)** |
| 2026-12-18 | **DEC-08** | Halt live DB verification and mark Phase 3 **CONDITIONAL / BLOCKED** without Docker/CLI or staging credentials. | Prevents any destructive testing against production DB and avoids creating unapproved paid infrastructure. | **Active (Phase 3)** |
