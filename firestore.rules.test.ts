/**
 * Security Rules Verification Spec — BE BLUSH Slot Booking & WhatsApp Reminders
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Unauthenticated PII Read on bookings',
    operation: 'get',
    path: '/bookings/bk_20261205_1000_test01',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Non-admin list scrape of customer bookings',
    operation: 'list',
    path: '/bookings',
    auth: { uid: 'guest_1', email: 'stranger@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Unverified admin email spoof attack',
    operation: 'list',
    path: '/bookings',
    auth: { uid: 'spoof_1', email: 'adithyaadhi0805@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Shadow / ghost field injection on booking create',
    operation: 'create',
    path: '/bookings/bk_20261205_1000_ghost',
    auth: null,
    payload: { isAdmin: true, status: 'held' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Pre-confirmed booking status shortcut by client',
    operation: 'create',
    path: '/bookings/bk_20261205_1000_shortcut',
    auth: null,
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Orphaned booking without atomic slotLock creation',
    operation: 'create',
    path: '/bookings/bk_20261205_1000_orphan',
    auth: null,
    payload: { slotKey: '2026-12-05_10-00', status: 'held' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Orphaned public slotLock without matching booking',
    operation: 'create',
    path: '/slotLocks/2026-12-05_10-00',
    auth: null,
    payload: { date: '2026-12-05', hour: 10, status: 'held', bookingId: 'nonexistent' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Non-admin studio block injection',
    operation: 'create',
    path: '/slotLocks/2026-12-05_11-00',
    auth: null,
    payload: { date: '2026-12-05', hour: 11, status: 'blocked', bookingId: 'studio_block' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Oversized document ID poisoning',
    operation: 'create',
    path: `/bookings/${'a'.repeat(160)}`,
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Forged client timestamp instead of server request.time',
    operation: 'create',
    path: '/bookings/bk_20261205_1200_fake',
    auth: null,
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Immutable booking field tampering on update',
    operation: 'update',
    path: '/bookings/bk_20261205_1000_test01',
    auth: { uid: 'owner', email: 'adithyaadhi0805@gmail.com', email_verified: true },
    payload: { referenceCode: 'BB-TAMPERED' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Self-assigned admin privilege escalation',
    operation: 'create',
    path: '/admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', role: 'owner' },
    expected: 'PERMISSION_DENIED',
  },
];
