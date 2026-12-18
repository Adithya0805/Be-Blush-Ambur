# BE BLUSH 2.0 — Phase 3 Security Verification

## 1. Verified Controls (Code & Handler Tests)
- **Fail-Closed Rate Limiting**: `api/book-slot.ts` and `api/booking-pass.ts` return `503` when `check_rate_limit` RPC is unreachable (`phase21Review.test.ts` PASS).
- **Hashed Rate-Limit Keys & Cleanup**: Keys are SHA-256 hashed (`hashRateLimitKey`) before storage in `api_rate_limits`; `010` deletes expired rows older than 1 hour.
- **No PII in Logs or Browser Storage**: Server `console.warn` omits phone/name/notes/reference; `useBookingFlow.ts` stores only non-PII `{ signatureHash, key, createdAtMs }` and `{ serviceIds, date }` in `sessionStorage`.
- **Direct RPC Revocation**: `008`, `009`, and `010` revoke `PUBLIC`/`anon`/`authenticated` `EXECUTE` on `create_booking_request`, `lookup_booking_pass`, `reschedule_booking_pass`, `cancel_booking_pass`, `check_rate_limit`, and `011` revokes `release_expired_holds`.
- **Chair & Duration Enforcement**: `010` enforces `salon` vs `bridal` chair eligibility and rejects `<= 0` or `> 360` minutes server-side.
- **Transactional Expired-Hold Cleanup**: Identified PL/pgSQL rollback when `010` threw after `DELETE`/`UPDATE`; added non-throwing `release_expired_holds()` in `011` invoked by `api/booking-pass.ts` on expiry.

## 2. Blocked Live Security Verification
- Runtime RLS enforcement across `anon`, `non-admin`, and `admin` JWTs on staging remains **BLOCKED** pending staging DB setup.
