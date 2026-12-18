# BE BLUSH 2.0 — Phase 3.10 Release Readiness & Compatibility

## 1. Release Decision: **CONDITIONAL / NO-GO FOR PRODUCTION UNTIL STAGING DB PASSES**
Code, unit/schema/API tests, production build, mocked E2E, mobile responsiveness, and 4G performance measurements are complete on `feat/beblush-v2-express-booking`. **Production release is held** until migrations `009`–`011` and the 5 live integration + 2-browser E2E suites pass on an isolated staging Supabase project.

## 2. Deployment Compatibility Analysis

| Component Pair | Compatibility Behavior | Action Required |
| --- | --- | --- |
| **Old cached browser session vs `009`/`010`** | Old browser JS calling `supabase.rpc('lookup_booking_pass')` directly receives permission denied because `009` revokes `anon` access. | Coordinated cutover: deploy `009`–`011` -> deploy Vercel app/API immediately; users refresh if cached. **Do NOT restore `anon` RPC grants.** |
| **Old `/api/book-slot` (9-arg) vs `009`/`010`/`011`** | `create_booking_request` has `DEFAULT NULL` on `p_idempotency_key` and `p_request_hash`, remaining 100% compatible with 9-arg callers. | Safe zero-downtime DB-first upgrade. |
| **Historical bookings (pre-`009` 15m grace)** | `reschedule_booking_pass` preserves `v_row.slot_count` rather than forcing new ceiling rounding. | Fully backwards compatible. |
| **Expired holds cleanup (`010` vs `011`)** | `010` `RAISE EXCEPTION` rolled back inline `DELETE`/`UPDATE`. `011` adds `release_expired_holds()` called by `api/booking-pass.ts` on expiry. | Apply `011` with `009` & `010`. |

## 3. Recommended Forward-Fix / Rollback Sequence
1. **Staging First**: Apply `001`–`011` on isolated staging Supabase -> run live RLS, concurrency, idempotency, rate-limit, and 2-browser E2E tests.
2. **Production Cutover (After Approval)**: Apply `009`, `010`, `011` -> deploy Vercel `main`.
3. **Rollback**: Revert Vercel deployment if UI regression occurs; use forward-fix SQL migrations for DB issues (never restore insecure `anon` grants on `create_booking_request` or pass RPCs).
