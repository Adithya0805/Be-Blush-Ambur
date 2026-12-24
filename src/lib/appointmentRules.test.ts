import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord, DualChairDateLocksMap } from '../lib/bookingService';
import { DEFAULT_STUDIO_SETTINGS } from '../lib/studioSettingsRules';
import {
  buildAppointmentsCsv,
  canCompleteBooking,
  computeAppointmentMetrics,
  evaluateRescheduleHours,
  normalizePhoneSearch,
  resolvePresetDateRange,
} from '../features/studio-os/modules/appointments/appointmentRules';
import { istDateHourToEpochMs } from '../features/studio-os/modules/overview/overviewMetrics';

function makeBooking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    id: overrides.id ?? 'bk_1',
    referenceCode: overrides.referenceCode ?? 'BB-TEST-001',
    chairId: overrides.chairId ?? 'salon',
    date: overrides.date ?? '2026-12-18',
    hour: overrides.hour ?? 11,
    slotCount: overrides.slotCount ?? 1,
    slotKey: overrides.slotKey ?? '2026-12-18_salon_11',
    slotKeys: overrides.slotKeys ?? ['2026-12-18_salon_11'],
    estimatedMinutes: overrides.estimatedMinutes ?? 60,
    startEpochMs: overrides.startEpochMs ?? 1_700_000_000_000,
    serviceId: overrides.serviceId ?? 'svc_1',
    serviceName: overrides.serviceName ?? 'Hydra Facial',
    priceLabel: overrides.priceLabel ?? '₹1,500',
    customerName: overrides.customerName ?? 'Ananya Test',
    customerPhone: overrides.customerPhone ?? '9000011111',
    notes: overrides.notes ?? 'Secret customer note',
    status: overrides.status ?? 'confirmed',
    source: overrides.source ?? 'online',
    paymentTerms: 'pay_at_studio',
    createdAtMs: overrides.createdAtMs ?? 1_700_000_000_000,
    expiresAtMs: overrides.expiresAtMs ?? null,
    ...overrides,
  };
}

test('resolvePresetDateRange and normalizePhoneSearch compute exact IST bounds and phone digits', () => {
  assert.deepEqual(resolvePresetDateRange('today', '2026-12-18'), {
    startDate: '2026-12-18',
    endDate: '2026-12-18',
  });
  assert.deepEqual(resolvePresetDateRange('tomorrow', '2026-12-18'), {
    startDate: '2026-12-19',
    endDate: '2026-12-19',
  });
  assert.deepEqual(resolvePresetDateRange('upcoming', '2026-12-18'), {
    startDate: '2026-12-18',
    endDate: '2027-01-17',
  });
  assert.deepEqual(resolvePresetDateRange('history', '2026-12-18'), {
    startDate: '2026-09-19',
    endDate: '2026-12-17',
  });
  assert.equal(normalizePhoneSearch('+91 90000-11111'), '9000011111');
  assert.equal(normalizePhoneSearch('Ananya'), 'Ananya');
});

test('computeAppointmentMetrics handles >200 records, excludes expired holds, and blocks future completion', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 10);

  const many: BookingRecord[] = Array.from({ length: 240 }, (_, i) =>
    makeBooking({
      id: `bk_${i}`,
      status: i % 4 === 0 ? 'confirmed' : i % 4 === 1 ? 'completed' : 'cancelled',
    })
  );
  many.push(makeBooking({ id: 'exp', status: 'held', expiresAtMs: nowMs - 5000 }));
  many.push(makeBooking({ id: 'act', status: 'held', expiresAtMs: nowMs + 60_000 }));

  const metrics = computeAppointmentMetrics({
    bookings: many,
    nowMs,
    isDataReady: true,
    totalCount: 242,
  });
  assert.equal(metrics.totalCount, 242);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.confirmedCount, 60);
  assert.equal(metrics.completedCount, 60);
  assert.equal(metrics.cancelledOrRejectedCount, 120);

  const afterEndMs = istDateHourToEpochMs(todayStr, 12);
  const beforeEndMs = istDateHourToEpochMs(todayStr, 11) + 30 * 60_000;
  assert.equal(
    canCompleteBooking(makeBooking({ date: '2026-12-18', hour: 11, slotCount: 1, status: 'confirmed' }), todayStr, afterEndMs),
    true
  );
  assert.equal(
    canCompleteBooking(makeBooking({ date: '2026-12-18', hour: 11, slotCount: 1, status: 'confirmed' }), todayStr, beforeEndMs),
    false
  );
  assert.equal(
    canCompleteBooking(makeBooking({ date: '2026-12-19', hour: 11, slotCount: 1, status: 'confirmed' }), todayStr, afterEndMs),
    false
  );
});

test('evaluateRescheduleHours respects duration span, blocked slots, past hours, and own booking slots', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 12);
  const booking = makeBooking({
    id: 'bk_move',
    chairId: 'salon',
    date: todayStr,
    hour: 15,
    slotCount: 2,
  });

  const locks: DualChairDateLocksMap = {
    salon: {
      14: {
        slotKey: `${todayStr}_salon_14`,
        date: todayStr,
        chairId: 'salon',
        hour: 14,
        status: 'blocked',
        bookingId: '',
      },
      15: {
        slotKey: `${todayStr}_salon_15`,
        date: todayStr,
        chairId: 'salon',
        hour: 15,
        status: 'confirmed',
        bookingId: 'bk_move',
      },
      16: {
        slotKey: `${todayStr}_salon_16`,
        date: todayStr,
        chairId: 'salon',
        hour: 16,
        status: 'confirmed',
        bookingId: 'bk_move',
      },
    },
    bridal: {},
  };

  const options = evaluateRescheduleHours({
    booking,
    targetDate: todayStr,
    todayStr,
    settings: DEFAULT_STUDIO_SETTINGS,
    locksByChair: locks,
    nowMs,
  });

  const hr12 = options.find((o) => o.hour === 12);
  const hr13 = options.find((o) => o.hour === 13); // 13+14 -> blocked at 14
  const hr15 = options.find((o) => o.hour === 15); // own slots -> allowed
  const hr20 = options.find((o) => o.hour === 20); // 20+21 -> out of operating hours

  assert.equal(hr12?.available, false);
  assert.equal(hr12?.reason, 'past');
  assert.equal(hr13?.available, false);
  assert.equal(hr13?.reason, 'blocked');
  assert.equal(hr15?.available, true);
  assert.equal(hr20?.available, false);
  assert.equal(hr20?.reason, 'insufficient_span');
});

test('buildAppointmentsCsv protects against formula injection, omits phones by default, and flags partial exports', () => {
  const csv = buildAppointmentsCsv({
    bookings: [
      makeBooking({
        customerName: '=CMD|calc!A0',
        customerPhone: '9000099999',
        notes: 'private note',
      }),
    ],
    scopeLabel: 'Today',
    totalCount: 250,
  });

  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes("'=CMD|calc!A0"));
  assert.ok(csv.includes('Current-page export (1 of 250 total matching rows)'));
  assert.equal(csv.includes('9000099999'), false);
  assert.equal(csv.includes('private note'), false);
});
