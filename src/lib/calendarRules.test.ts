import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord, DualChairDateLocksMap } from '../lib/bookingService';
import { DEFAULT_STUDIO_SETTINGS } from '../lib/studioSettingsRules';
import {
  buildChairTimeline,
  resolveCalendarRange,
  shiftCalendarDate,
  summarizeCalendarDay,
} from '../features/studio-os/modules/calendar/calendarRules';
import { istDateHourToEpochMs } from '../features/studio-os/modules/overview/overviewMetrics';

function makeBooking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    id: overrides.id ?? 'bk_1',
    referenceCode: overrides.referenceCode ?? 'BB-CAL-1',
    chairId: overrides.chairId ?? 'salon',
    date: overrides.date ?? '2026-12-18',
    hour: overrides.hour ?? 10,
    slotCount: overrides.slotCount ?? 1,
    slotKey: overrides.slotKey ?? '2026-12-18_salon_10',
    slotKeys: overrides.slotKeys ?? ['2026-12-18_salon_10'],
    estimatedMinutes: overrides.estimatedMinutes ?? 60,
    startEpochMs: overrides.startEpochMs ?? 1_700_000_000_000,
    serviceId: overrides.serviceId ?? 'svc_1',
    serviceName: overrides.serviceName ?? 'Facial',
    priceLabel: overrides.priceLabel ?? '₹2,000',
    customerName: overrides.customerName ?? 'Ananya Test',
    customerPhone: overrides.customerPhone ?? '9000011111',
    notes: overrides.notes ?? '',
    status: overrides.status ?? 'confirmed',
    source: overrides.source ?? 'online',
    paymentTerms: 'pay_at_studio',
    createdAtMs: overrides.createdAtMs ?? 1_700_000_000_000,
    expiresAtMs: overrides.expiresAtMs ?? null,
    ...overrides,
  };
}

test('resolveCalendarRange and shiftCalendarDate handle week, month, year, and leap-year boundaries', () => {
  const week = resolveCalendarRange('week', '2026-12-18');
  assert.equal(week.dates.length, 7);
  assert.equal(week.startDate, '2026-12-13');
  assert.equal(week.endDate, '2026-12-19');

  assert.equal(shiftCalendarDate('month', '2026-12-18', 1), '2027-01-01');
  assert.equal(shiftCalendarDate('month', '2024-03-10', -1), '2024-02-01');

  const leapMonth = resolveCalendarRange('month', '2024-02-15');
  assert.ok(leapMonth.dates.includes('2024-02-29'));
});

test('buildChairTimeline renders multi-hour bookings continuously, hides unknown slots until ready, and respects holidays', () => {
  const todayStr = '2026-12-18';
  const nowMs = istDateHourToEpochMs(todayStr, 11);

  const notReady = buildChairTimeline({
    chairId: 'salon',
    dateStr: todayStr,
    todayStr,
    settings: DEFAULT_STUDIO_SETTINGS,
    bookings: [],
    locksForDate: undefined,
    dataReady: false,
    nowMs,
  });
  assert.ok(notReady.every((slot) => slot.state === 'unknown'));

  const multiHour = makeBooking({
    id: 'bk_span',
    chairId: 'salon',
    date: todayStr,
    hour: 13,
    slotCount: 3,
    status: 'confirmed',
  });
  const expiredHold = makeBooking({
    id: 'bk_exp',
    chairId: 'salon',
    date: todayStr,
    hour: 17,
    slotCount: 1,
    status: 'held',
    expiresAtMs: nowMs - 1000,
  });
  const locks: DualChairDateLocksMap = {
    salon: {
      16: {
        slotKey: `${todayStr}_salon_16`,
        date: todayStr,
        chairId: 'salon',
        hour: 16,
        status: 'blocked',
        bookingId: '',
      },
    },
    bridal: {},
  };

  const timeline = buildChairTimeline({
    chairId: 'salon',
    dateStr: todayStr,
    todayStr,
    settings: DEFAULT_STUDIO_SETTINGS,
    bookings: [multiHour, expiredHold],
    locksForDate: locks,
    dataReady: true,
    nowMs,
  });

  const h13 = timeline.find((s) => s.hour === 13);
  const h14 = timeline.find((s) => s.hour === 14);
  const h16 = timeline.find((s) => s.hour === 16);
  const h17 = timeline.find((s) => s.hour === 17);

  assert.equal(h13?.isBookingStart, true);
  assert.equal(h13?.bookingSpan, 3);
  assert.equal(h14?.isBookingStart, false);
  assert.equal(h14?.booking?.id, 'bk_span');
  assert.equal(h16?.state, 'blocked');
  assert.equal(h17?.state, 'available'); // expired hold reclaimed

  const holidaySummary = summarizeCalendarDay({
    dateStr: todayStr,
    bookings: [multiHour, expiredHold],
    settings: {
      ...DEFAULT_STUDIO_SETTINGS,
      holidays: [{ date: todayStr, chairScope: 'all', label: 'Eid Holiday' }],
    },
    nowMs,
  });
  assert.equal(holidaySummary.isHoliday, true);
  assert.equal(holidaySummary.totalCount, 1); // expired hold excluded
});
