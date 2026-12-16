import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAdminCacheStats,
  getCachedBookingsRange,
  getCachedSlotLocksRange,
  invalidateAdminBookingCache,
  invalidateAdminSlotLocksCache,
  setCachedBookingsRange,
  setCachedSlotLocksRange,
} from './adminCache.js';
import type { BookingRecord, PureDualChairLocks } from './bookingService.js';

function makeBooking(id: string, date: string): BookingRecord {
  return {
    id,
    referenceCode: `BB-261220-${id.toUpperCase()}`,
    chairId: 'salon',
    slotKey: `${date}_salon_10-00`,
    slotCount: 1,
    slotKeys: [`${date}_salon_10-00`],
    estimatedMinutes: 60,
    date,
    hour: 10,
    startEpochMs: 1_795_000_000_000,
    serviceId: 'hydrafacial',
    serviceName: 'Hydra Facial',
    priceLabel: '₹4,000',
    customerName: 'Kavitha S',
    customerPhone: '919876543210',
    notes: '',
    status: 'confirmed',
    source: 'online',
    paymentTerms: 'pay_at_studio',
  };
}

test('adminCache stores date ranges, respects TTL, and invalidates overlapping dates', () => {
  invalidateAdminBookingCache();

  const b1 = makeBooking('b1', '2026-12-20');
  const b2 = makeBooking('b2', '2026-12-21');
  setCachedBookingsRange('2026-12-20', '2026-12-22', [b1, b2], true);

  const hit = getCachedBookingsRange('2026-12-20', '2026-12-22', 60_000);
  assert.ok(hit);
  assert.equal(hit.bookings.length, 2);
  assert.equal(getAdminCacheStats().cachedRangesCount, 1);

  // Expired TTL returns null
  const expired = getCachedBookingsRange('2026-12-20', '2026-12-22', -1);
  assert.equal(expired, null);

  // Unrelated date invalidation preserves the range
  invalidateAdminBookingCache('2026-12-25');
  assert.ok(getCachedBookingsRange('2026-12-20', '2026-12-22', 60_000));

  // Overlapping date invalidation evicts only affected ranges
  invalidateAdminBookingCache('2026-12-21');
  assert.equal(getCachedBookingsRange('2026-12-20', '2026-12-22', 60_000), null);
});

test('adminCache caches slot lock ranges and invalidates selectively', () => {
  invalidateAdminSlotLocksCache();
  const map: Record<string, PureDualChairLocks> = {
    '2026-12-16': {
      salon: {
        10: {
          slotKey: '2026-12-16_salon_10-00',
          date: '2026-12-16',
          chairId: 'salon',
          hour: 10,
          status: 'blocked',
          bookingId: 'studio_block',
        },
      },
      bridal: {},
    },
  };
  setCachedSlotLocksRange('2026-12-01', '2026-12-31', map);
  const hit = getCachedSlotLocksRange('2026-12-01', '2026-12-31', 60_000);
  assert.ok(hit);
  assert.equal(hit.locksByDate['2026-12-16'].salon[10].status, 'blocked');

  invalidateAdminSlotLocksCache('2027-01-05');
  assert.ok(getCachedSlotLocksRange('2026-12-01', '2026-12-31', 60_000));

  invalidateAdminSlotLocksCache('2026-12-16');
  assert.equal(getCachedSlotLocksRange('2026-12-01', '2026-12-31', 60_000), null);
});
