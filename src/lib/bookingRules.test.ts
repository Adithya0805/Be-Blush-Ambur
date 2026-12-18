/**
 * Unit tests for Spark-only pure booking rules (3-hour holds, expiry reclamation,
 * owner sorting with new requests first, .ics calendar with 2-hour alert, bilingual status).
 *
 * Run with: npx tsx --test src/lib/bookingRules.test.ts
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingCalendarIcs,
  buildClientHoldWhatsAppUrl,
  buildOwnerDecisionWhatsAppUrl,
  calculateRequiredSlots,
  calculateStrictBookingSlots,
  computeHoldExpiryMs,
  evaluateConsecutiveStartHourPure,
  getCustomerBookingStatusInfo,
  HOLD_EXPIRY_MS,
  isSlotLockBlocking,
  isSlotLockExpired,
  PureSlotLock,
  sortBookingsOwnerFirst,
  validateBookingDurationMinutes,
} from './bookingRules.js';

test('3-hour hold expiration marks only expired held locks as reclaimable', () => {
  const createdAtMs = 1_795_000_000_000;
  const expiresAtMs = computeHoldExpiryMs(createdAtMs);
  assert.equal(expiresAtMs - createdAtMs, HOLD_EXPIRY_MS);
  assert.equal(HOLD_EXPIRY_MS, 3 * 60 * 60 * 1000);

  const heldLock: PureSlotLock = {
    slotKey: '2026-12-28_salon_10-00',
    date: '2026-12-28',
    chairId: 'salon',
    hour: 10,
    status: 'held',
    bookingId: 'bk_1',
    expiresAtMs,
  };

  assert.equal(isSlotLockExpired(heldLock, createdAtMs + 60_000), false);
  assert.equal(isSlotLockBlocking(heldLock, createdAtMs + 60_000), true);

  // At exact expiry or after -> open/reclaimable
  assert.equal(isSlotLockExpired(heldLock, expiresAtMs), true);
  assert.equal(isSlotLockBlocking(heldLock, expiresAtMs), false);

  // Confirmed and blocked locks never expire
  const confirmedLock: PureSlotLock = { ...heldLock, status: 'confirmed' };
  const blockedLock: PureSlotLock = { ...heldLock, status: 'blocked', bookingId: 'studio_block' };
  assert.equal(isSlotLockExpired(confirmedLock, expiresAtMs + 99_999_999), false);
  assert.equal(isSlotLockBlocking(confirmedLock, expiresAtMs + 99_999_999), true);
  assert.equal(isSlotLockBlocking(blockedLock, expiresAtMs + 99_999_999), true);
});

test('evaluateConsecutiveStartHourPure treats expired hold as available slot', () => {
  const createdAtMs = 1_795_000_000_000;
  const expiredAtMs = createdAtMs - 10_000; // Already expired
  const locks: Record<number, PureSlotLock> = {
    11: {
      slotKey: '2099-05-10_salon_11-00',
      date: '2099-05-10',
      chairId: 'salon',
      hour: 11,
      status: 'held',
      bookingId: 'bk_expired',
      expiresAtMs: expiredAtMs,
    },
    14: {
      slotKey: '2099-05-10_salon_14-00',
      date: '2099-05-10',
      chairId: 'salon',
      hour: 14,
      status: 'confirmed',
      bookingId: 'bk_confirmed',
      expiresAtMs: expiredAtMs,
    },
  };

  assert.deepEqual(
    evaluateConsecutiveStartHourPure('2099-05-10', 11, 2, locks, 'salon', undefined, createdAtMs),
    { available: true, hours: [11, 12] }
  );

  assert.deepEqual(
    evaluateConsecutiveStartHourPure('2099-05-10', 14, 1, locks, 'salon', undefined, createdAtMs),
    { available: false, reason: 'locked', blockingHour: 14 }
  );
});

test('Customer booking status presents "Request received" in English and Tamil', () => {
  const enHeld = getCustomerBookingStatusInfo('held', 'en', false);
  const taHeld = getCustomerBookingStatusInfo('held', 'ta', false);
  assert.equal(enHeld.label, 'Request received');
  assert.equal(taHeld.label, 'கோரிக்கை பெறப்பட்டது');

  const enRejected = getCustomerBookingStatusInfo('rejected', 'en');
  assert.equal(enRejected.label, 'Rejected');
});

test('Owner dashboard sorts new held requests first (newest first)', () => {
  const input = [
    { id: 'c1', status: 'confirmed' as const, createdAtMs: 500 },
    { id: 'h1', status: 'held' as const, createdAtMs: 100 },
    { id: 'r1', status: 'rejected' as const, createdAtMs: 900 },
    { id: 'h2', status: 'held' as const, createdAtMs: 400 },
    { id: 'd1', status: 'completed' as const, createdAtMs: 800 },
  ];
  const sorted = sortBookingsOwnerFirst(input);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ['h2', 'h1', 'c1', 'd1', 'r1']
  );
});

test('Calendar .ics generator emits IST->UTC times and 2-hour VALARM alert without reminders claims', () => {
  const ics = buildBookingCalendarIcs({
    referenceCode: 'BB-261220-AB12',
    customerName: 'Divya K',
    serviceName: 'Korean Glass Facial',
    chairId: 'salon',
    date: '2026-12-20',
    hour: 9, // 9:00 AM IST = 03:30 UTC
    slotCount: 2, // ends 11:00 AM IST = 05:30 UTC
    priceLabel: '₹3,500',
    nowMs: Date.UTC(2026, 11, 19, 10, 0, 0),
  });

  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART:20261220T033000Z/);
  assert.match(ics, /DTEND:20261220T053000Z/);
  assert.match(ics, /BEGIN:VALARM/);
  assert.match(ics, /TRIGGER:-PT2H/);
  assert.match(ics, /END:VALARM/);
  assert.match(ics, /SUMMARY:BE BLUSH Studio — Korean Glass Facial/);
});

test('WhatsApp builders create valid wa.me URLs with zero automatic reminder promises', () => {
  const guestUrl = decodeURIComponent(
    buildClientHoldWhatsAppUrl({
      referenceCode: 'BB-261220-AB12',
      customerName: 'Divya',
      serviceName: 'Hydra Facial',
      date: '2026-12-20',
      hour: 10,
      lang: 'en',
    })
  );
  assert.match(guestUrl, /^https:\/\/wa\.me\/918825438080\?text=/);
  assert.match(guestUrl, /BB-261220-AB12/);
  assert.doesNotMatch(guestUrl, /24 hour|2-hour reminder|automated/i);

  const confirmUrl = decodeURIComponent(
    buildOwnerDecisionWhatsAppUrl('confirmed', {
      referenceCode: 'BB-261220-AB12',
      customerName: 'Divya',
      customerPhone: '919876543210',
      chairId: 'salon',
      serviceName: 'Hydra Facial',
      date: '2026-12-20',
      hour: 10,
    })
  );
  assert.match(confirmUrl, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.match(confirmUrl, /CONFIRMED/);
  assert.doesNotMatch(confirmUrl, /24 hours and 2 hours/i);

  const rejectUrl = decodeURIComponent(
    buildOwnerDecisionWhatsAppUrl('rejected', {
      referenceCode: 'BB-261220-AB12',
      customerName: 'Divya',
      customerPhone: '919876543210',
      chairId: 'salon',
      serviceName: 'Hydra Facial',
      date: '2026-12-20',
      hour: 10,
    })
  );
  assert.match(rejectUrl, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.match(rejectUrl, /unable to confirm/i);

  const taConfirmUrl = decodeURIComponent(
    buildOwnerDecisionWhatsAppUrl(
      'confirmed',
      {
        referenceCode: 'BB-261220-AB12',
        customerName: 'திவ்யா',
        customerPhone: '919876543210',
        chairId: 'bridal',
        serviceName: 'HD Bridal Makeup',
        date: '2026-12-20',
        hour: 6,
      },
      'ta'
    )
  );
  assert.match(taConfirmUrl, /உறுதி செய்யப்பட்டது/);
  assert.match(taConfirmUrl, /மணப்பெண் அறை/);
});

test('Strict ceiling duration boundaries (15..360 min) and 361 min rejection', () => {
  const expected: Array<[number, number]> = [
    [15, 1],
    [30, 1],
    [59, 1],
    [60, 1],
    [61, 2],
    [75, 2],
    [90, 2],
    [120, 2],
    [135, 3],
    [180, 3],
    [359, 6],
    [360, 6],
  ];

  for (const [minutes, slots] of expected) {
    assert.equal(calculateRequiredSlots(minutes), slots, `calculateRequiredSlots(${minutes})`);
    assert.equal(calculateStrictBookingSlots(minutes), slots, `calculateStrictBookingSlots(${minutes})`);
    const res = validateBookingDurationMinutes(minutes);
    assert.equal(res.valid, true, `validateBookingDurationMinutes(${minutes})`);
    if (res.valid) {
      assert.equal(res.slotCount, slots);
    }
  }

  for (const invalidMinutes of [0, -15, Number.NaN, 361]) {
    const res = validateBookingDurationMinutes(invalidMinutes);
    assert.equal(res.valid, false);
    if (!res.valid) {
      assert.ok(res.messageEn.length > 10);
      assert.ok(res.messageTa.length > 10);
    }
    assert.throws(() => calculateStrictBookingSlots(invalidMinutes));
  }
});
