import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beginAdminCacheSession,
  clearLegacyPrivateBrowserCaches,
  getCachedBookingsRange,
  setCachedBookingsRange,
} from '../lib/adminCache';
import type { BookingRecord } from '../lib/bookingService';
import type { CustomerProfileRecord } from '../lib/customerDirectoryRules';
import {
  buildCustomerCrmRows,
  computeCustomerMetrics,
  filterCustomerCrmRows,
} from '../features/studio-os/modules/customers/customerRules';

function makeProfile(overrides: Partial<CustomerProfileRecord>): CustomerProfileRecord {
  const digits = overrides.phoneDigits ?? '9000011111';
  return {
    id: digits,
    phoneDigits: digits,
    phoneDisplay: `+91 ${digits}`,
    name: overrides.name ?? 'Ananya Test',
    vip: overrides.vip ?? false,
    preferredChair: overrides.preferredChair ?? 'salon',
    tags: overrides.tags ?? [],
    notes: overrides.notes ?? '',
    ...overrides,
  };
}

function makeBooking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    id: overrides.id ?? 'bk_1',
    referenceCode: overrides.referenceCode ?? 'BB-CRM-1',
    chairId: overrides.chairId ?? 'salon',
    date: overrides.date ?? '2026-11-01',
    hour: overrides.hour ?? 10,
    slotCount: overrides.slotCount ?? 1,
    slotKey: overrides.slotKey ?? '2026-11-01_salon_10',
    slotKeys: overrides.slotKeys ?? ['2026-11-01_salon_10'],
    estimatedMinutes: overrides.estimatedMinutes ?? 60,
    startEpochMs: overrides.startEpochMs ?? 1_700_000_000_000,
    serviceId: overrides.serviceId ?? 'svc_1',
    serviceName: overrides.serviceName ?? 'Facial',
    priceLabel: overrides.priceLabel ?? '₹2,000',
    customerName: overrides.customerName ?? 'Ananya Test',
    customerPhone: overrides.customerPhone ?? '9000011111',
    notes: overrides.notes ?? '',
    status: overrides.status ?? 'completed',
    source: overrides.source ?? 'online',
    paymentTerms: 'pay_at_studio',
    createdAtMs: overrides.createdAtMs ?? 1_700_000_000_000,
    expiresAtMs: overrides.expiresAtMs ?? null,
    ...overrides,
  };
}

test('adminCache prevents stale async writes after session epoch invalidation (logout)', () => {
  const epochBeforeLogout = beginAdminCacheSession();
  beginAdminCacheSession(); // simulates logout / new session

  const staleWrite = setCachedBookingsRange(
    '2026-12-20',
    '2026-12-18',
    [makeBooking({ id: 'stale_1' })],
    { expectedSessionEpoch: epochBeforeLogout }
  );
  assert.equal(staleWrite, null);
  assert.equal(getCachedBookingsRange('2026-12-01', '2026-12-18'), null);
  clearLegacyPrivateBrowserCaches();
});

test('buildCustomerCrmRows, filterCustomerCrmRows, and computeCustomerMetrics classify VIP, repeat, and follow-up accurately', () => {
  const todayStr = '2026-12-18';
  const profiles = [
    makeProfile({ phoneDigits: '9000011111', name: 'Ananya VIP', vip: true, tags: ['Bridal'] }),
    makeProfile({ phoneDigits: '9000022222', name: 'Kavya Repeat', preferredChair: 'bridal' }),
    makeProfile({ phoneDigits: '9000033333', name: 'Meera OptOut', tags: ['opt-out'] }),
  ];

  const bookings = [
    makeBooking({ id: 'b1', customerPhone: '9000011111', date: '2026-10-10', status: 'completed', priceLabel: '₹3,000' }),
    makeBooking({ id: 'b2', customerPhone: '9000022222', date: '2026-10-01', status: 'completed', priceLabel: '₹2,000' }),
    makeBooking({ id: 'b3', customerPhone: '9000022222', date: '2026-11-05', status: 'completed', priceLabel: '₹2,500' }),
    makeBooking({ id: 'b4', customerPhone: '9000022222', date: '2026-12-20', status: 'cancelled', priceLabel: '₹9,000' }),
    makeBooking({ id: 'b5', customerPhone: '9000033333', date: '2026-10-01', status: 'completed', priceLabel: '₹1,500' }),
  ];

  const rows = buildCustomerCrmRows({
    profiles,
    bookings,
    todayStr,
    followUpThresholdDays: 30,
  });

  const ananya = rows.find((r) => r.phoneDigits === '9000011111')!;
  const kavya = rows.find((r) => r.phoneDigits === '9000022222')!;
  const meera = rows.find((r) => r.phoneDigits === '9000033333')!;

  assert.equal(ananya.followUpEligible, true);
  assert.equal(kavya.completedVisitsInPeriod, 2);
  assert.equal(kavya.estimatedCompletedValueInr, 4500);
  assert.equal(meera.followUpEligible, false); // opt-out respected

  assert.equal(filterCustomerCrmRows({ rows, segment: 'vip' }).length, 1);
  assert.equal(filterCustomerCrmRows({ rows, segment: 'repeat' }).length, 1);
  assert.equal(filterCustomerCrmRows({ rows, segment: 'followup' }).length, 2);
  assert.equal(filterCustomerCrmRows({ rows, segment: 'all', search: 'Bridal' }).length, 1);

  const metrics = computeCustomerMetrics({
    rows,
    totalSavedCount: 540,
    isDataReady: true,
    isBookingsTruncated: false,
  });
  assert.equal(metrics.savedCustomersTotal, 540);
  assert.equal(metrics.repeatCustomersCount, 1);
  assert.equal(metrics.vipCustomersCount, 1);
  assert.equal(metrics.followUpSuggestedCount, 2);
});
