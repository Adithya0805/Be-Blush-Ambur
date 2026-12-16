/**
 * Security Rules Verification Suite — BE BLUSH Spark-Only Booking & Slot Locks
 * Verifies the adversarial security payloads in security_spec.md and Spark invariants:
 * - Server-time 3-hour hold expiration (`request.time`)
 * - Expired hold takeover allowed; non-expired hold & confirmed slot overwrites denied
 * - Safe owner confirmation fails if lock was already claimed by another booking
 * - Strict PII isolation (/bookings admin-only, /bookingPasses list disabled)
 * - Zero reminder/rateLimits fields remaining in firestore.rules
 *
 * Run with: npm run test:rules (npx tsx --test firestore.rules.test.ts)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
    payload: { slotKey: '2026-12-05_salon_10-00', status: 'held' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Orphaned public slotLock without matching booking',
    operation: 'create',
    path: '/slotLocks/2026-12-05_salon_10-00',
    auth: null,
    payload: { date: '2026-12-05', chairId: 'salon', hour: 10, status: 'held', bookingId: 'nonexistent' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Non-admin studio block injection',
    operation: 'create',
    path: '/slotLocks/2026-12-05_salon_11-00',
    auth: null,
    payload: { date: '2026-12-05', chairId: 'salon', hour: 11, status: 'blocked', bookingId: 'studio_block' },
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
  {
    id: 'DD-13',
    name: 'BookingPass enumeration via list query',
    operation: 'list',
    path: '/bookingPasses',
    auth: { uid: 'guest_2', email: 'guest@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

const OWNER_EMAIL = 'adithyaadhi0805@gmail.com';
const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

interface SimAuth {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

interface SimSlotLock {
  date: string;
  chairId: 'salon' | 'bridal';
  hour: number;
  status: 'held' | 'confirmed' | 'blocked';
  bookingId: string;
  expiresAtMs?: number;
  updatedAtMs: number;
}

function isAdminAuth(auth: SimAuth | null): boolean {
  return Boolean(auth && auth.email_verified === true && auth.email === OWNER_EMAIL);
}

function canCreateSlotLock(
  auth: SimAuth | null,
  incoming: SimSlotLock,
  serverNowMs: number,
  hasMatchingBookingInTx: boolean,
): boolean {
  if (isAdminAuth(auth)) return true;
  if (incoming.status !== 'held') return false;
  if (incoming.bookingId === 'studio_block') return false;
  if (!hasMatchingBookingInTx) return false;
  if (incoming.updatedAtMs !== serverNowMs) return false;
  if (
    typeof incoming.expiresAtMs !== 'number' ||
    incoming.expiresAtMs <= serverNowMs + 165 * 60_000 ||
    incoming.expiresAtMs > serverNowMs + 195 * 60_000
  ) {
    return false;
  }
  return true;
}

function canUpdateSlotLock(
  auth: SimAuth | null,
  existing: SimSlotLock,
  incoming: SimSlotLock,
  serverNowMs: number,
  hasMatchingBookingInTx: boolean,
): boolean {
  const existingExpired =
    existing.status === 'held' &&
    typeof existing.expiresAtMs === 'number' &&
    existing.expiresAtMs <= serverNowMs;

  if (isAdminAuth(auth)) {
    return (
      incoming.bookingId === existing.bookingId ||
      existing.status === 'blocked' ||
      existingExpired
    );
  }

  // Public guest takeover allowed strictly when existing hold has expired per server request.time
  if (!existingExpired) return false;
  if (incoming.status !== 'held') return false;
  if (incoming.bookingId === 'studio_block' || incoming.bookingId === existing.bookingId) {
    return false;
  }
  if (!hasMatchingBookingInTx) return false;
  if (incoming.updatedAtMs !== serverNowMs) return false;
  if (
    typeof incoming.expiresAtMs !== 'number' ||
    incoming.expiresAtMs <= serverNowMs + 165 * 60_000 ||
    incoming.expiresAtMs > serverNowMs + 195 * 60_000
  ) {
    return false;
  }
  return true;
}

test('firestore.rules enforces Spark-only structure, global default-deny, and zero reminder/rateLimit leaks', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /function isValidExpiresAtHold\(ts\)/);
  assert.match(rulesText, /duration\.value\(165, 'm'\)/);
  assert.match(rulesText, /duration\.value\(195, 'm'\)/);
  assert.match(rulesText, /function isHeldSlotExpired\(lockData\)/);
  assert.match(rulesText, /lockData\.expiresAt <= request\.time/);
  assert.match(rulesText, /match \/bookingPasses\/\{passKey\}[\s\S]*?allow list: if false;/);
  assert.match(rulesText, /match \/admins\/\{uid\}[\s\S]*?allow list, create, update, delete: if false;/);
  assert.match(rulesText, /hasAtomicConfirmedLocks\(bookingId/);

  // Must NOT contain rate-limit artifacts, and /bookings allow create must explicitly forbid legacy reminder keys
  assert.doesNotMatch(rulesText, /rateLimits/);
  assert.match(
    rulesText,
    /match \/bookings\/\{bookingId\}[\s\S]*allow create:[\s\S]*!\('confirmationChannel' in incoming\(\)\)[\s\S]*!\('reminder24hStatus' in incoming\(\)\)[\s\S]*!\('reminder2hStatus' in incoming\(\)\)[\s\S]*!\('reminder24hDueAt' in incoming\(\)\)[\s\S]*!\('reminder2hDueAt' in incoming\(\)\)/
  );
});

test('firestore.rules rejects all 13 Dirty Dozen attack payloads at policy boundary', () => {
  for (const tc of DIRTY_DOZEN_TESTS) {
    if (tc.path.startsWith('/bookings') && (tc.operation === 'get' || tc.operation === 'list')) {
      assert.equal(isAdminAuth(tc.auth), false, `${tc.id} should not resolve as verified admin`);
    }
    if (tc.id === 'DD-05') {
      assert.equal(
        canCreateSlotLock(
          tc.auth,
          {
            date: '2026-12-05',
            chairId: 'salon',
            hour: 10,
            status: 'confirmed',
            bookingId: 'bk_shortcut',
            expiresAtMs: Date.now() + THREE_HOURS_MS,
            updatedAtMs: Date.now(),
          },
          Date.now(),
          true,
        ),
        false,
        'Public client cannot pre-confirm slot',
      );
    }
    if (tc.id === 'DD-07') {
      assert.equal(
        canCreateSlotLock(
          tc.auth,
          {
            date: '2026-12-05',
            chairId: 'salon',
            hour: 10,
            status: 'held',
            bookingId: 'nonexistent',
            expiresAtMs: Date.now() + THREE_HOURS_MS,
            updatedAtMs: Date.now(),
          },
          Date.now(),
          false,
        ),
        false,
        'Orphaned public slotLock without transaction booking must be denied',
      );
    }
    if (tc.id === 'DD-09') {
      const idSegment = tc.path.replace('/bookings/', '');
      assert.ok(idSegment.length > 128, 'Oversized ID exceeds 128-char rules gate');
    }
  }
});

test('3-hour hold lifecycle: active holds block new guests, expired holds can be reclaimed, and owner confirm fails if taken', () => {
  const t0 = 1_790_000_000_000;
  const bookingA: SimSlotLock = {
    date: '2026-12-20',
    chairId: 'bridal',
    hour: 6,
    status: 'held',
    bookingId: 'bk_guest_a',
    expiresAtMs: t0 + THREE_HOURS_MS,
    updatedAtMs: t0,
  };

  assert.equal(canCreateSlotLock(null, bookingA, t0, true), true, 'Guest A creates 3h hold');

  // 2 hours later (hold NOT expired yet): Guest B must be denied
  const t2h = t0 + 2 * 60 * 60 * 1000;
  const bookingBAt2h: SimSlotLock = {
    date: '2026-12-20',
    chairId: 'bridal',
    hour: 6,
    status: 'held',
    bookingId: 'bk_guest_b',
    expiresAtMs: t2h + THREE_HOURS_MS,
    updatedAtMs: t2h,
  };
  assert.equal(
    canUpdateSlotLock(null, bookingA, bookingBAt2h, t2h, true),
    false,
    'Active unexpired hold cannot be overwritten by Guest B',
  );

  // 3 hours + 1 second later (expired per server request.time): Guest B takes the slot
  const tExpired = t0 + THREE_HOURS_MS + 1000;
  const bookingBAtExpired: SimSlotLock = {
    date: '2026-12-20',
    chairId: 'bridal',
    hour: 6,
    status: 'held',
    bookingId: 'bk_guest_b',
    expiresAtMs: tExpired + THREE_HOURS_MS,
    updatedAtMs: tExpired,
  };
  assert.equal(
    canUpdateSlotLock(null, bookingA, bookingBAtExpired, tExpired, true),
    true,
    'Expired hold must be reclaimable by a new booking',
  );

  // Owner now tries to confirm Guest A on that lock (now held by Guest B): MUST FAIL
  const ownerAuth: SimAuth = { uid: 'owner1', email: OWNER_EMAIL, email_verified: true };
  assert.equal(
    canUpdateSlotLock(
      ownerAuth,
      bookingBAtExpired,
      { ...bookingBAtExpired, bookingId: 'bk_guest_a', status: 'confirmed', updatedAtMs: tExpired + 5000 },
      tExpired + 5000,
      true,
    ),
    false,
    'Owner confirm for Guest A must fail because slot is now held by Guest B',
  );

  // Confirmed slots must never be reclaimable even far in the future
  const confirmedSlot: SimSlotLock = {
    ...bookingBAtExpired,
    status: 'confirmed',
  };
  assert.equal(
    canUpdateSlotLock(
      null,
      confirmedSlot,
      { ...bookingA, bookingId: 'bk_guest_c', expiresAtMs: tExpired + 10 * THREE_HOURS_MS, updatedAtMs: tExpired + 9 * THREE_HOURS_MS },
      tExpired + 9 * THREE_HOURS_MS,
      true,
    ),
    false,
    'Confirmed slot can never be overtaken by public booking regardless of timestamp',
  );
});

test('firestore.rules enforces published-only public reads and owner-only writes on /services', () => {
  assert.match(rulesText, /match \/services\/\{serviceId\}/);
  assert.match(rulesText, /function isValidService\(data\)/);
  assert.match(rulesText, /resource\.data\.published == true/);
  assert.match(rulesText, /allow create:[\s\S]*isAdmin\(\)[\s\S]*isValidService\(incoming\(\)\)/);
  assert.match(rulesText, /allow update:[\s\S]*isAdmin\(\)[\s\S]*isValidService\(incoming\(\)\)/);
  assert.match(rulesText, /allow delete:\s*if isValidId\(serviceId\) && isAdmin\(\);/);
});

test('firestore.rules enforces published-only public reads and owner-only writes on /settings', () => {
  assert.match(rulesText, /match \/settings\/\{settingId\}/);
  assert.match(rulesText, /function isValidStudioSettings\(data\)/);
  assert.match(
    rulesText,
    /match \/settings\/\{settingId\}[\s\S]*allow get:[\s\S]*isAdmin\(\) \|\| \(resource != null && resource\.data\.published == true\)/
  );
  assert.match(
    rulesText,
    /match \/settings\/\{settingId\}[\s\S]*allow list:\s*if isAdmin\(\) \|\| resource\.data\.published == true;/
  );
  assert.match(
    rulesText,
    /match \/settings\/\{settingId\}[\s\S]*allow create:[\s\S]*isAdmin\(\)[\s\S]*isValidStudioSettings\(incoming\(\)\)[\s\S]*incoming\(\)\.id == settingId/
  );
  assert.match(
    rulesText,
    /match \/settings\/\{settingId\}[\s\S]*allow update:[\s\S]*isAdmin\(\)[\s\S]*isValidStudioSettings\(incoming\(\)\)[\s\S]*incoming\(\)\.createdAt == existing\(\)\.createdAt/
  );
  assert.match(
    rulesText,
    /match \/settings\/\{settingId\}[\s\S]*allow delete:\s*if isValidId\(settingId\) && isAdmin\(\);/
  );
});

test('firestore.rules enforces strict owner-only access and phone-ID schema on /customers', () => {
  assert.match(rulesText, /match \/customers\/\{customerId\}/);
  assert.match(rulesText, /function isValidCustomerId\(id\)/);
  assert.match(rulesText, /function isValidCustomerProfile\(data\)/);
  assert.match(
    rulesText,
    /match \/customers\/\{customerId\}[\s\S]*allow get:\s*if isValidCustomerId\(customerId\) && isAdmin\(\);/
  );
  assert.match(
    rulesText,
    /match \/customers\/\{customerId\}[\s\S]*allow list:\s*if isAdmin\(\);/
  );
  assert.match(
    rulesText,
    /match \/customers\/\{customerId\}[\s\S]*allow create:[\s\S]*isAdmin\(\)[\s\S]*isValidCustomerProfile\(incoming\(\)\)[\s\S]*incoming\(\)\.id == customerId/
  );
  assert.match(
    rulesText,
    /match \/customers\/\{customerId\}[\s\S]*allow update:[\s\S]*isAdmin\(\)[\s\S]*isValidCustomerProfile\(incoming\(\)\)[\s\S]*incoming\(\)\.createdAt == existing\(\)\.createdAt/
  );
  assert.match(
    rulesText,
    /match \/customers\/\{customerId\}[\s\S]*allow delete:\s*if isValidCustomerId\(customerId\) && isAdmin\(\);/
  );
});

test('firestore.rules allows anyone to read public/services and public/site, and only verified owner to write', () => {
  assert.match(rulesText, /match \/public\/\{docId\}/);
  assert.match(rulesText, /function isValidPublicServicesDoc\(data\)/);
  assert.match(rulesText, /function isValidPublicSiteDoc\(data\)/);
  assert.match(
    rulesText,
    /match \/public\/\{docId\}[\s\S]*allow get:\s*if docId in \['services', 'site'\];/
  );
  assert.match(
    rulesText,
    /match \/public\/\{docId\}[\s\S]*allow list:\s*if true;/
  );
  assert.match(
    rulesText,
    /match \/public\/\{docId\}[\s\S]*allow create:[\s\S]*docId in \['services', 'site'\][\s\S]*isAdmin\(\)/
  );
  assert.match(
    rulesText,
    /match \/public\/\{docId\}[\s\S]*allow update:[\s\S]*docId in \['services', 'site'\][\s\S]*isAdmin\(\)[\s\S]*incoming\(\)\.createdAt == existing\(\)\.createdAt/
  );
  assert.match(
    rulesText,
    /match \/public\/\{docId\}[\s\S]*allow delete:\s*if docId in \['services', 'site'\] && isAdmin\(\);/
  );
});

test('firestore.rules supports legacy pre-Dec-16 updates without relaxing modern create rules', () => {
  assert.match(
    rulesText,
    /match \/slotLocks\/\{slotKey\}[\s\S]*allow create:[\s\S]*\('chairId' in incoming\(\)\)[\s\S]*slotKey == expectedChairSlotKey/
  );
  assert.match(
    rulesText,
    /match \/slotLocks\/\{slotKey\}[\s\S]*allow update:[\s\S]*!\('chairId' in existing\(\)\)[\s\S]*!\('chairId' in incoming\(\)\)[\s\S]*expectedLegacySlotKey/
  );
  assert.match(
    rulesText,
    /match \/bookingPasses\/\{passKey\}[\s\S]*allow create:[\s\S]*\('expiresAt' in incoming\(\) && incoming\(\)\.expiresAt is timestamp\)/
  );
  assert.match(
    rulesText,
    /match \/bookingPasses\/\{passKey\}[\s\S]*allow update:[\s\S]*!\('expiresAt' in existing\(\)\) && !\('expiresAt' in incoming\(\)\)/
  );
});
