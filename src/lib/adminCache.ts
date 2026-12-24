import type { BookingRecord, PureDualChairLocks } from './bookingService';

export interface CachedRangeEntry {
  key: string;
  startDate: string;
  endDate: string;
  bookings: BookingRecord[];
  fetchedAt: number;
  sessionEpoch: number;
}

export interface CachedSlotLocksRangeEntry {
  key: string;
  startDate: string;
  endDate: string;
  locksByDate: Record<string, PureDualChairLocks>;
  fetchedAt: number;
  sessionEpoch: number;
}

const DEFAULT_RANGE_TTL_MS = 5 * 60 * 1000;
const LEGACY_LOCAL_CUSTOMER_KEY = 'beblush_admin_customers_cache_v1';
const LEGACY_SESSION_BOOKING_PREFIX = 'beblush_admin_range_v1:';
const LEGACY_SESSION_LOCKS_PREFIX = 'beblush_admin_locks_v1:';

const rangeCache = new Map<string, CachedRangeEntry>();
const lockRangeCache = new Map<string, CachedSlotLocksRangeEntry>();
let totalRangeFetchReads = 0;
let adminCacheSessionEpoch = 1;

function makeRangeKey(startDate: string, endDate: string): string {
  return `${startDate}..${endDate}`;
}

/**
 * Removes any legacy customer or booking PII entries persisted in browser storage
 * by earlier application versions.
 */
export function clearLegacyPrivateBrowserCaches(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_LOCAL_CUSTOMER_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (
        k &&
        (k.startsWith(LEGACY_SESSION_BOOKING_PREFIX) ||
          k.startsWith(LEGACY_SESSION_LOCKS_PREFIX))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export function getAdminCacheSessionEpoch(): number {
  return adminCacheSessionEpoch;
}

export function beginAdminCacheSession(): number {
  adminCacheSessionEpoch += 1;
  rangeCache.clear();
  lockRangeCache.clear();
  clearLegacyPrivateBrowserCaches();
  return adminCacheSessionEpoch;
}

function serializeBookingForCache(b: BookingRecord): BookingRecord {
  return {
    id: b.id,
    referenceCode: b.referenceCode,
    passKey: b.passKey,
    chairId: b.chairId,
    slotKey: b.slotKey,
    slotCount: b.slotCount,
    slotKeys: [...b.slotKeys],
    estimatedMinutes: b.estimatedMinutes,
    date: b.date,
    hour: b.hour,
    startEpochMs: b.startEpochMs,
    serviceId: b.serviceId,
    serviceName: b.serviceName,
    priceLabel: b.priceLabel,
    customerName: b.customerName,
    customerPhone: b.customerPhone,
    notes: b.notes,
    status: b.status,
    source: b.source,
    paymentTerms: b.paymentTerms,
    expiresAtMs: b.expiresAtMs ?? null,
    createdAtMs: b.createdAtMs,
    createdAt: null,
    updatedAt: null,
  };
}

function readCachedEntry<T extends { fetchedAt: number; sessionEpoch: number }>(
  memMap: Map<string, T>,
  key: string,
  ttlMs: number
): T | null {
  const now = Date.now();
  const inMem = memMap.get(key);
  if (
    inMem &&
    inMem.sessionEpoch === adminCacheSessionEpoch &&
    now - inMem.fetchedAt <= ttlMs
  ) {
    return inMem;
  }
  if (inMem && inMem.sessionEpoch !== adminCacheSessionEpoch) {
    memMap.delete(key);
  }
  return null;
}

function invalidateCacheMap<T extends { startDate: string; endDate: string }>(
  memMap: Map<string, T>,
  targetDate?: string
): void {
  if (!targetDate) {
    memMap.clear();
  } else {
    for (const [key, entry] of memMap.entries()) {
      if (targetDate >= entry.startDate && targetDate <= entry.endDate) {
        memMap.delete(key);
      }
    }
  }
}

export function getCachedBookingsRange(
  startDate: string,
  endDate: string,
  ttlMs = DEFAULT_RANGE_TTL_MS
): CachedRangeEntry | null {
  const key = makeRangeKey(startDate, endDate);
  const entry = readCachedEntry(rangeCache, key, ttlMs);
  if (!entry) return null;
  totalRangeFetchReads += 1;
  return {
    ...entry,
    bookings: entry.bookings.map(serializeBookingForCache),
  };
}

export function setCachedBookingsRange(
  startDate: string,
  endDate: string,
  bookings: BookingRecord[],
  isCompleteOrOptions?: boolean | { isComplete?: boolean; expectedSessionEpoch?: number }
): CachedRangeEntry | null {
  const expectedSessionEpoch =
    typeof isCompleteOrOptions === 'object' && isCompleteOrOptions?.expectedSessionEpoch !== undefined
      ? isCompleteOrOptions.expectedSessionEpoch
      : adminCacheSessionEpoch;
  if (expectedSessionEpoch !== adminCacheSessionEpoch) {
    return null;
  }
  const key = makeRangeKey(startDate, endDate);
  const entry: CachedRangeEntry = {
    key,
    startDate,
    endDate,
    bookings: bookings.map(serializeBookingForCache),
    fetchedAt: Date.now(),
    sessionEpoch: adminCacheSessionEpoch,
  };
  rangeCache.set(key, entry);
  return entry;
}

export function invalidateAdminBookingCache(targetDate?: string): void {
  invalidateCacheMap(rangeCache, targetDate);
  clearLegacyPrivateBrowserCaches();
}

export function getCachedSlotLocksRange(
  startDate: string,
  endDate: string,
  ttlMs = DEFAULT_RANGE_TTL_MS
): CachedSlotLocksRangeEntry | null {
  const key = makeRangeKey(startDate, endDate);
  return readCachedEntry(lockRangeCache, key, ttlMs);
}

export function setCachedSlotLocksRange(
  startDate: string,
  endDate: string,
  locksByDate: Record<string, PureDualChairLocks>,
  expectedSessionEpoch: number = adminCacheSessionEpoch
): CachedSlotLocksRangeEntry | null {
  if (expectedSessionEpoch !== adminCacheSessionEpoch) {
    return null;
  }
  const key = makeRangeKey(startDate, endDate);
  const entry: CachedSlotLocksRangeEntry = {
    key,
    startDate,
    endDate,
    locksByDate,
    fetchedAt: Date.now(),
    sessionEpoch: adminCacheSessionEpoch,
  };
  lockRangeCache.set(key, entry);
  return entry;
}

export function invalidateAdminSlotLocksCache(targetDate?: string): void {
  invalidateCacheMap(lockRangeCache, targetDate);
  clearLegacyPrivateBrowserCaches();
}

export function getAdminCacheStats(): {
  cachedRangesCount: number;
  cachedSlotLockRangesCount: number;
  bookingRangesCached: number;
  slotLockRangesCached: number;
  cacheHits: number;
} {
  return {
    cachedRangesCount: rangeCache.size,
    cachedSlotLockRangesCount: lockRangeCache.size,
    bookingRangesCached: rangeCache.size,
    slotLockRangesCached: lockRangeCache.size,
    cacheHits: totalRangeFetchReads,
  };
}
