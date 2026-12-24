import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  classifyRescheduleError,
  clearAllPendingAdminReschedules,
  clearPendingAdminReschedule,
  evaluateRescheduleReconciliation,
  isLiveAdminRescheduleEnabled,
  isUncertainRescheduleError,
  readPendingAdminReschedule,
  savePendingAdminReschedule,
  type BookingRecord,
} from './bookingService';
import {
  canRescheduleBooking,
  evaluateRescheduleHours,
} from '../features/studio-os/modules/appointments/appointmentRules';
import { DEFAULT_STUDIO_SETTINGS } from './studioSettingsRules';

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id: 'bk_test_001',
    referenceCode: 'BB-261228-TEST',
    chairId: 'salon',
    date: '2099-05-10',
    hour: 11,
    slotCount: 2,
    slotKey: '2099-05-10_salon_11-00',
    slotKeys: ['2099-05-10_salon_11-00', '2099-05-10_salon_12-00'],
    startEpochMs: Date.parse('2099-05-10T11:00:00+05:30'),
    paymentTerms: 'pay_at_studio',
    estimatedMinutes: 120,
    serviceId: 'sk-hydrafacial',
    serviceName: 'Korean Hydra Facial',
    priceLabel: '₹1,800',
    customerName: 'Synthetic Guest',
    customerPhone: '9000012345',
    notes: '',
    status: 'confirmed',
    source: 'online',
    createdAtMs: Date.now() - 3600_000,
    ...overrides,
  };
}

test('live atomic admin rescheduling is disabled by default', () => {
  assert.equal(isLiveAdminRescheduleEnabled(), false);
});

test('Studio OS reschedule integration uses RPC exclusively with zero legacy/direct fallback', () => {
  const actionMenu = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/appointments/AppointmentActionMenu.tsx'),
    'utf8'
  );
  const drawer = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/appointments/AppointmentDetailDrawer.tsx'),
    'utf8'
  );
  const dialog = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/appointments/AppointmentRescheduleDialog.tsx'),
    'utf8'
  );
  const calendar = readFileSync(
    resolve(process.cwd(), 'src/features/studio-os/modules/calendar/LiveCalendarModule.tsx'),
    'utf8'
  );

  assert.match(actionMenu, /isLiveAdminRescheduleEnabled/);
  assert.match(drawer, /isLiveAdminRescheduleEnabled/);
  assert.match(dialog, /isLiveAdminRescheduleEnabled/);
  assert.match(dialog, /rescheduleAdminBookingAtomic/);
  assert.match(dialog, /reconcileAdminReschedule/);
  assert.match(dialog, /getAdminCacheSessionEpoch\(\)/);
  assert.match(dialog, /submittingRef\.current/);
  assert.match(calendar, /AppointmentRescheduleDialog/);
  assert.equal(calendar.includes('onReschedule={() => {}}'), false);

  for (const src of [actionMenu, drawer, dialog, calendar]) {
    assert.equal(/\brescheduleAdminBooking\s*\(/.test(src), false);
    assert.equal(/\.from\(\s*['"]booking_slots['"]\s*\)\s*\.\s*(insert|update|upsert|delete)/.test(src), false);
  }
});

test('canRescheduleBooking allows confirmed and active holds, rejects expired/closed statuses', () => {
  const now = Date.parse('2026-12-24T10:00:00Z');
  assert.equal(canRescheduleBooking(makeBooking({ status: 'confirmed' }), now), true);
  assert.equal(canRescheduleBooking(makeBooking({ status: 'held', expiresAtMs: now + 60_000 }), now), true);
  assert.equal(canRescheduleBooking(makeBooking({ status: 'held', expiresAtMs: now - 1000 }), now), false);
  assert.equal(canRescheduleBooking(makeBooking({ status: 'completed' }), now), false);
  assert.equal(canRescheduleBooking(makeBooking({ status: 'cancelled' }), now), false);
  assert.equal(canRescheduleBooking(makeBooking({ status: 'rejected' }), now), false);
});

test('classifyRescheduleError distinguishes deterministic rejections vs uncertain network errors', () => {
  assert.deepEqual(classifyRescheduleError(new Error('Selected target slot is already reserved by another appointment.')), { kind: 'occupied', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Studio is closed on this date for a holiday.')), { kind: 'holiday', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Selected time is outside studio operating hours.')), { kind: 'out_of_hours', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('One of the selected hours is blocked by the studio.')), { kind: 'blocked', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Cannot reschedule to a past time slot.')), { kind: 'past', uncertain: false });
  assert.deepEqual(classifyRescheduleError(Object.assign(new Error('Administrator access required.'), { code: '42501' })), { kind: 'unauthorized', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Only held or confirmed bookings can be rescheduled.')), { kind: 'ineligible_status', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Bridal and special-event services require the Bridal Suite.')), { kind: 'resource_mismatch', uncertain: false });
  assert.deepEqual(classifyRescheduleError(new Error('Gateway timeout')), { kind: 'unknown', uncertain: true });
  assert.equal(isUncertainRescheduleError(new Error('Connection reset')), true);
});

test('evaluateRescheduleHours blocks occupied, holiday, and insufficient multi-hour span', () => {
  const bk = makeBooking({ date: '2099-05-10', hour: 11, slotCount: 2 });
  const options = evaluateRescheduleHours({
    booking: bk,
    targetDate: '2099-05-10',
    todayStr: '2099-05-01',
    settings: DEFAULT_STUDIO_SETTINGS,
    locksByChair: {
      salon: {
        11: { chairId: 'salon', date: '2099-05-10', hour: 11, slotKey: 'k1', status: 'confirmed', bookingId: bk.id },
        12: { chairId: 'salon', date: '2099-05-10', hour: 12, slotKey: 'k2', status: 'confirmed', bookingId: bk.id },
        15: { chairId: 'salon', date: '2099-05-10', hour: 15, slotKey: 'k3', status: 'confirmed', bookingId: 'other_bk' },
      },
      bridal: {},
    },
    nowMs: Date.parse('2099-05-01T06:00:00Z'),
  });
  // Own slot (11) stays available; 14-15 overlaps other_bk at 15; 20 cannot fit 2h span
  assert.equal(options.find((o) => o.hour === 11)?.available, true);
  assert.equal(options.find((o) => o.hour === 14)?.reason, 'occupied');
  assert.equal(options.find((o) => o.hour === 15)?.reason, 'occupied');
  assert.equal(options.find((o) => o.hour === 20)?.reason, 'insufficient_span');

  const holidayOptions = evaluateRescheduleHours({
    booking: bk,
    targetDate: '2099-05-11',
    todayStr: '2099-05-01',
    settings: {
      ...DEFAULT_STUDIO_SETTINGS,
      holidays: [{ date: '2099-05-11', label: 'Festival', chairScope: 'all' }],
    },
    locksByChair: { salon: {}, bridal: {} },
    nowMs: Date.parse('2099-05-01T06:00:00Z'),
  });
  assert.equal(holidayOptions.every((o) => !o.available && o.reason === 'holiday'), true);
});

test('evaluateRescheduleReconciliation returns unchanged only when all original slots are intact with zero unexpected target locks', () => {
  const bk = makeBooking({ date: '2099-05-10', hour: 11, slotCount: 2, chairId: 'salon' });

  // Intact original slots, zero target locks -> unchanged
  const intact = evaluateRescheduleReconciliation(bk, '2099-05-10', 15, 'salon', bk, {
    '2099-05-10': {
      salon: {
        11: { chairId: 'salon', date: '2099-05-10', hour: 11, slotKey: 'k11', status: 'confirmed', bookingId: bk.id },
        12: { chairId: 'salon', date: '2099-05-10', hour: 12, slotKey: 'k12', status: 'confirmed', bookingId: bk.id },
      },
      bridal: {},
    },
  });
  assert.equal(intact.status, 'unchanged');

  // Missing one original consecutive slot -> mismatch (NOT unchanged!)
  const missingOrig = evaluateRescheduleReconciliation(bk, '2099-05-10', 15, 'salon', bk, {
    '2099-05-10': {
      salon: {
        11: { chairId: 'salon', date: '2099-05-10', hour: 11, slotKey: 'k11', status: 'confirmed', bookingId: bk.id },
      },
      bridal: {},
    },
  });
  assert.equal(missingOrig.status, 'mismatch');

  // Unexpected target slot owned by same booking -> mismatch (NOT unchanged!)
  const unexpectedTarget = evaluateRescheduleReconciliation(bk, '2099-05-10', 15, 'salon', bk, {
    '2099-05-10': {
      salon: {
        11: { chairId: 'salon', date: '2099-05-10', hour: 11, slotKey: 'k11', status: 'confirmed', bookingId: bk.id },
        12: { chairId: 'salon', date: '2099-05-10', hour: 12, slotKey: 'k12', status: 'confirmed', bookingId: bk.id },
        15: { chairId: 'salon', date: '2099-05-10', hour: 15, slotKey: 'k15', status: 'confirmed', bookingId: bk.id },
      },
      bridal: {},
    },
  });
  assert.equal(unexpectedTarget.status, 'mismatch');

  // Committed target with clean removal of original -> committed
  const movedBk = { ...bk, hour: 15, slotKey: '2099-05-10_salon_15-00', slotKeys: ['2099-05-10_salon_15-00', '2099-05-10_salon_16-00'] };
  const committed = evaluateRescheduleReconciliation(bk, '2099-05-10', 15, 'salon', movedBk, {
    '2099-05-10': {
      salon: {
        15: { chairId: 'salon', date: '2099-05-10', hour: 15, slotKey: 'k15', status: 'confirmed', bookingId: bk.id },
        16: { chairId: 'salon', date: '2099-05-10', hour: 16, slotKey: 'k16', status: 'confirmed', bookingId: bk.id },
      },
      bridal: {},
    },
  });
  assert.equal(committed.status, 'committed');

  // Committed target WITH stale original slot still present -> mismatch
  const staleOrig = evaluateRescheduleReconciliation(bk, '2099-05-10', 15, 'salon', movedBk, {
    '2099-05-10': {
      salon: {
        11: { chairId: 'salon', date: '2099-05-10', hour: 11, slotKey: 'k11', status: 'confirmed', bookingId: bk.id },
        15: { chairId: 'salon', date: '2099-05-10', hour: 15, slotKey: 'k15', status: 'confirmed', bookingId: bk.id },
        16: { chairId: 'salon', date: '2099-05-10', hour: 16, slotKey: 'k16', status: 'confirmed', bookingId: bk.id },
      },
      bridal: {},
    },
  });
  assert.equal(staleOrig.status, 'mismatch');
});

test('pending admin reschedule state persists within session epoch and clears safely on session change', () => {
  clearAllPendingAdminReschedules();
  const bk = makeBooking({ id: 'bk_pending_01' });

  assert.equal(
    savePendingAdminReschedule(
      { epoch: 5, booking: bk, targetDate: '2099-05-10', targetHour: 15, targetChair: 'salon' },
      5
    ),
    true
  );

  // Same session epoch reads it back intact (simulating dialog close + module navigation)
  const sameSession = readPendingAdminReschedule('bk_pending_01', 5);
  assert.equal(sameSession?.targetHour, 15);
  assert.equal(sameSession?.targetDate, '2099-05-10');

  // Stale epoch write rejected
  assert.equal(
    savePendingAdminReschedule(
      { epoch: 5, booking: bk, targetDate: '2099-05-10', targetHour: 16, targetChair: 'salon' },
      6
    ),
    false
  );

  // Reading under new session epoch returns null and evicts the old session record
  assert.equal(readPendingAdminReschedule('bk_pending_01', 6), null);
  assert.equal(readPendingAdminReschedule('bk_pending_01', 5), null);

  // Clearing explicitly removes only matching epoch entry
  savePendingAdminReschedule(
    { epoch: 7, booking: bk, targetDate: '2099-05-10', targetHour: 17, targetChair: 'salon' },
    7
  );
  clearPendingAdminReschedule('bk_pending_01', 6); // Wrong epoch ignored
  assert.equal(readPendingAdminReschedule('bk_pending_01', 7)?.targetHour, 17);
  clearPendingAdminReschedule('bk_pending_01', 7);
  assert.equal(readPendingAdminReschedule('bk_pending_01', 7), null);
});
