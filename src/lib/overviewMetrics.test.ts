import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord, WaitlistRequestRecord } from '../lib/bookingService';
import { DEFAULT_STUDIO_SETTINGS } from '../lib/studioSettingsRules';
import {
  buildActionQueue,
  buildTodaySchedule,
  buildWeeklyPerformance,
  computeChairAvailability,
  computeOverviewKpis,
  findNextConfirmedAppointment,
  getIstGreetingPeriod,
  istDateHourToEpochMs,
} from '../features/studio-os/modules/overview/overviewMetrics';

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
    serviceId: overrides.serviceId ?? 'svc_1',
    serviceName: overrides.serviceName ?? 'Hydra Facial',
    priceLabel: overrides.priceLabel ?? '₹1,500',
    customerName: overrides.customerName ?? 'Ananya Test',
    customerPhone: overrides.customerPhone ?? '9000011111',
    notes: overrides.notes ?? '',
    status: overrides.status ?? 'confirmed',
    source: overrides.source ?? 'online',
    startEpochMs: overrides.startEpochMs ?? 1_700_000_000_000,
    paymentTerms: 'pay_at_studio',
    createdAtMs: overrides.createdAtMs ?? 1_700_000_000_000,
    expiresAtMs: overrides.expiresAtMs ?? null,
    ...overrides,
  };
}

test('computeOverviewKpis distinguishes confirmed, completed, future holds, expired holds, and excludes cancelled/rejected value', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 10);

  const notLoaded = computeOverviewKpis({ bookings: [], todayStr, nowMs, hasLoaded: false });
  assert.equal(notLoaded.isDataReady, false);
  assert.equal(notLoaded.todayVisitsTotal, null);
  assert.equal(notLoaded.estimatedBookingValueInr, null);

  const bookings: BookingRecord[] = [
    makeBooking({ id: 'b1', status: 'confirmed', date: todayStr, priceLabel: '₹2,000' }),
    makeBooking({ id: 'b2', status: 'completed', date: todayStr, priceLabel: '₹1,500' }),
    makeBooking({ id: 'b3', status: 'cancelled', date: todayStr, priceLabel: '₹5,000' }),
    makeBooking({ id: 'b4', status: 'rejected', date: todayStr, priceLabel: '₹4,000' }),
    makeBooking({
      id: 'b5',
      status: 'held',
      date: todayStr,
      priceLabel: '₹1,000',
      expiresAtMs: nowMs + 20 * 60_000,
    }),
    makeBooking({
      id: 'b6',
      status: 'held',
      date: '2026-12-19',
      priceLabel: '₹3,000',
      expiresAtMs: nowMs + 60 * 60_000,
    }),
    makeBooking({
      id: 'b7',
      status: 'held',
      date: todayStr,
      priceLabel: '₹999',
      expiresAtMs: nowMs - 1000, // expired hold must not be counted
    }),
  ];

  const kpis = computeOverviewKpis({ bookings, todayStr, nowMs, hasLoaded: true });
  assert.equal(kpis.isDataReady, true);
  assert.equal(kpis.todayVisitsTotal, 2);
  assert.equal(kpis.todayConfirmedCount, 1);
  assert.equal(kpis.todayCompletedCount, 1);
  assert.equal(kpis.completedTodayCount, 1);
  assert.equal(kpis.pendingRequestsTotal, 2);
  assert.equal(kpis.pendingTodayCount, 1);
  assert.equal(kpis.pendingFutureCount, 1);
  assert.equal(kpis.estimatedBookingValueInr, 3500);
});

test('buildActionQueue prioritizes expiring holds, excludes expired holds, includes waitlist and independent sync errors', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 10);

  const bookings: BookingRecord[] = [
    makeBooking({ id: 'expired', status: 'held', expiresAtMs: nowMs - 5000 }),
    makeBooking({ id: 'later', status: 'held', expiresAtMs: nowMs + 120 * 60_000 }),
    makeBooking({ id: 'urgent', status: 'held', expiresAtMs: nowMs + 15 * 60_000 }),
  ];

  const waitlist: WaitlistRequestRecord[] = [
    {
      id: 'w1',
      date: todayStr,
      chairId: 'salon',
      serviceId: 'svc_1',
      serviceName: 'Facial',
      priceLabel: '₹1,500',
      estimatedMinutes: 60,
      slotCount: 1,
      notes: '',
      customerName: 'Meera Demo',
      customerPhone: '9000022222',
      preferredWindow: 'evening',
      status: 'waiting',
    },
  ];

  const queue = buildActionQueue({
    bookings,
    waitlist,
    syncErrors: { bookings: '', waitlist: 'Waitlist timeout', locks: '' },
    nowMs,
  });

  assert.equal(queue.length, 4);
  assert.equal(queue[0].kind, 'expiring_hold');
  assert.equal(queue[1].kind, 'pending_hold');
  assert.equal(queue[2].kind, 'waitlist');
  assert.equal(queue[3].kind, 'sync_error');
});

test('findNextConfirmedAppointment and buildTodaySchedule use IST time accurately', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 10) + 15 * 60_000; // 10:15 AM IST

  const bookings = [
    makeBooking({ id: 'past', status: 'confirmed', date: todayStr, hour: 10 }),
    makeBooking({ id: 'held_early', status: 'held', date: todayStr, hour: 11 }),
    makeBooking({ id: 'next_12', status: 'confirmed', date: todayStr, hour: 12 }),
    makeBooking({ id: 'later_15', status: 'confirmed', date: todayStr, hour: 15 }),
  ];

  const next = findNextConfirmedAppointment({ bookings, todayStr, nowMs });
  assert.ok(next);
  assert.equal(next.booking.id, 'next_12');
  assert.equal(next.minutesRemaining, 105);

  const schedule = buildTodaySchedule(bookings, todayStr);
  assert.deepEqual(
    schedule.map((b) => b.id),
    ['past', 'held_early', 'next_12', 'later_15']
  );
});

test('computeChairAvailability excludes past hours, blocked slots, active holds, and handles holidays', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 12); // 12:00 PM IST -> hours <= 12 are past

  const normalSummary = computeChairAvailability({
    chairId: 'salon',
    todayStr,
    settings: DEFAULT_STUDIO_SETTINGS,
    chairLocks: {
      13: {
        slotKey: `${todayStr}_salon_13`,
        date: todayStr,
        chairId: 'salon',
        hour: 13,
        status: 'confirmed',
        bookingId: 'bk_13',
      },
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
        status: 'held',
        bookingId: 'bk_15',
        expiresAtMs: nowMs - 1000, // expired hold becomes available!
      },
    },
    nowMs,
  });

  assert.equal(normalSummary.isHoliday, false);
  assert.equal(normalSummary.nextAvailableHour, 15);
  assert.equal(normalSummary.reservedHours, 1);
  assert.equal(normalSummary.blockedHours, 1);

  const holidaySettings = {
    ...DEFAULT_STUDIO_SETTINGS,
    holidays: [{ date: todayStr, chairScope: 'all' as const, label: 'Festival Closure' }],
  };
  const holidaySummary = computeChairAvailability({
    chairId: 'salon',
    todayStr,
    settings: holidaySettings,
    chairLocks: {},
    nowMs,
  });
  assert.equal(holidaySummary.isHoliday, true);
  assert.equal(holidaySummary.remainingBookableHours, 0);
  assert.equal(holidaySummary.nextAvailableHour, null);
});

test('buildWeeklyPerformance buckets 7-day IST window and getIstGreetingPeriod maps IST hours', () => {
  const todayStr = '2026-12-18';
  const bookings = [
    makeBooking({ id: 'w1', date: '2026-12-12', status: 'completed' }),
    makeBooking({ id: 'w2', date: '2026-12-18', status: 'confirmed' }),
    makeBooking({ id: 'w3', date: '2026-12-18', status: 'cancelled' }),
    makeBooking({ id: 'w4', date: '2026-12-10', status: 'completed' }), // outside 7-day window
  ];

  const weekly = buildWeeklyPerformance({ bookings, todayStr });
  assert.equal(weekly.startDate, '2026-12-12');
  assert.equal(weekly.endDate, '2026-12-18');
  assert.equal(weekly.days.length, 7);
  assert.equal(weekly.days[0].completed, 1);
  assert.equal(weekly.days[6].confirmed, 1);
  assert.equal(weekly.days[6].cancelled, 1);

  assert.equal(getIstGreetingPeriod(istDateHourToEpochMs(todayStr, 9)), 'morning');
  assert.equal(getIstGreetingPeriod(istDateHourToEpochMs(todayStr, 14)), 'afternoon');
  assert.equal(getIstGreetingPeriod(istDateHourToEpochMs(todayStr, 19)), 'evening');
});
