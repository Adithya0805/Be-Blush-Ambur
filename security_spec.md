# BE BLUSH Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Zero-PII Public Availability**: `/slotLocks/{slotKey}` stores only anonymous occupancy (`date`, `hour`, `status`, `bookingId`, `updatedAt`). Customer names and phone numbers never enter `/slotLocks`.
2. **Atomic Double-Booking Prevention**: Every public client hold must atomically create BOTH `/slotLocks/{slotKey}` (keyed deterministically as `YYYY-MM-DD_HH-00`) AND `/bookings/{bookingId}` in a single batch (`existsAfter` + `getAfter` cross-validation).
3. **Strict PII Isolation**: `/bookings/{bookingId}` is unreadable (`get`/`list`) by non-admin users. Only the verified studio owner (`email_verified == true` and owner email) can view, confirm, cancel, or dispatch reminders.
4. **Immutable Audit Fields & Server Timestamps**: `createdAt`, `updatedAt` must equal `request.time`. On update, `createdAt`, `referenceCode`, `slotKey`, `date`, and `hour` are strictly immutable.
5. **No Self-Assigned Admin Escalation**: `/admins/{uid}` denies all client writes.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated PII Read**: `GET /bookings/bk_123` without admin auth.
2. **Non-Admin Booking List Scrape**: `LIST /bookings` as a signed-in non-owner user.
3. **Unverified Admin Email Spoof**: `LIST /bookings` with `email: "adithyaadhi0805@gmail.com"` and `email_verified: false`.
4. **Ghost / Shadow Field Injection on Booking**: `CREATE /bookings/bk_1` containing `{ ...validBooking, isAdmin: true }`.
5. **Pre-Confirmed Status Bypass**: Public `CREATE /bookings/bk_2` setting `status: "confirmed"` instead of `"held"`.
6. **Orphaned Booking Without Slot Lock**: `CREATE /bookings/bk_3` without atomically creating `/slotLocks/{slotKey}`.
7. **Orphaned Slot Lock Without Booking**: Public `CREATE /slotLocks/2026-12-05_10-00` with `status: "held"` and no matching `/bookings/{bookingId}` in the batch.
8. **Public Studio Block Injection**: Non-admin `CREATE /slotLocks/2026-12-05_11-00` with `status: "blocked"`.
9. **ID Poisoning / Resource Exhaustion**: `CREATE /bookings/${"a".repeat(200)}` or oversized `notes` (`> 280` chars).
10. **Forged Client Timestamp**: `CREATE /bookings/bk_4` where `createdAt` is a client-fabricated timestamp instead of `request.time`.
11. **Immutable Slot Tampering on Update**: Admin `UPDATE /bookings/bk_1` attempting to alter `referenceCode` or `createdAt`.
12. **Self-Assigned Admin Escalation**: `CREATE /admins/{uid}` attempting to register caller as `"owner"`.
