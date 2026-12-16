# BE BLUSH Security Specification (Spark-Only Architecture)

## 1. Data Invariants
1. **Zero-PII Public Availability**: `/slotLocks/{slotKey}` stores only anonymous occupancy (`date`, `chairId`, `hour`, `status`, `bookingId`, `expiresAt`, `updatedAt`). Customer names and phone numbers never enter `/slotLocks`.
2. **Transactional Booking & 3-Hour Hold Expiry**: Every public online booking creates `/bookings/{bookingId}`, `/bookingPasses/{passKey}`, and consecutive `/slotLocks/{slotKey}` documents inside one Firestore transaction (`runTransaction`). Initial status is strictly `held` (`expiresAt` ~3 hours ahead of `request.time`).
3. **Server-Time Hold Reclamation**: Once an unconfirmed hold passes `expiresAt <= request.time`, a new booking may atomically overwrite `/slotLocks/{slotKey}` (`allow update` checks `existing().status == 'held' && existing().expiresAt <= request.time`), while `confirmed` and `blocked` locks can never be claimed by guests.
4. **Safe Owner Confirmation**: Owner confirmation checks inside both `runTransaction` and Firestore Rules that every `/slotLocks/{slotKey}` still belongs to the target `bookingId`. If another guest already took the expired slot, confirmation fails safely.
5. **Strict PII Isolation**: `/bookings/{bookingId}` is unreadable (`get`/`list`) by non-admin users. `/bookingPasses/{passKey}` disables `list` (`allow list: if false`), stores zero phone numbers or emails, and is readable only via exact `referenceCode_customerPhone` key.
6. **No Self-Assigned Admin Escalation**: `/admins/{uid}` denies all client writes.

## 2. Adversarial Security Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated PII Read**: `GET /bookings/bk_123` without admin auth.
2. **Non-Admin Booking List Scrape**: `LIST /bookings` as a signed-in non-owner user.
3. **Unverified Admin Email Spoof**: `LIST /bookings` with `email: "adithyaadhi0805@gmail.com"` and `email_verified: false`.
4. **Ghost / Shadow Field Injection on Booking**: `CREATE /bookings/bk_1` containing `{ ...validBooking, isAdmin: true }`.
5. **Pre-Confirmed Status Bypass**: Public `CREATE /bookings/bk_2` setting `status: "confirmed"` instead of `"held"`.
6. **Orphaned Booking Without Slot Lock**: `CREATE /bookings/bk_3` without atomically creating `/slotLocks/{slotKey}`.
7. **Orphaned Slot Lock Without Booking**: Public `CREATE /slotLocks/2026-12-05_salon_10-00` with `status: "held"` and no matching `/bookings/{bookingId}` in the transaction.
8. **Public Studio Block Injection**: Non-admin `CREATE /slotLocks/2026-12-05_salon_11-00` with `status: "blocked"`.
9. **Active Hold Hijack Before Expiry**: Public `UPDATE /slotLocks/2026-12-05_salon_10-00` where `existing().status == 'held'` and `existing().expiresAt > request.time`.
10. **Confirmed Slot Overwrite**: Public `UPDATE /slotLocks/2026-12-05_salon_10-00` where `existing().status == 'confirmed'`.
11. **Oversized ID / Forged Timestamp / Immutable Field Tampering**: Oversized `/bookings/...`, forged `createdAt`, or admin `UPDATE` mutating `referenceCode`.
12. **Self-Assigned Admin Escalation**: `CREATE /admins/{uid}` attempting to register caller as `"owner"`.
13. **BookingPass Enumeration**: `LIST /bookingPasses` by any client or non-admin.
