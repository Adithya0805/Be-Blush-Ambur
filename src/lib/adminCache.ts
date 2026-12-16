import type { BookingRecord, PureDualChairLocks } from './bookingService';

export interface CachedRangeEntry {
  key: string;
  startDate: string;
  endDate: string;
  bookings: BookingRecord[];
  fetchedAt: number;
}

export interface CachedSlotLocksRangeEntry {
  key: string;
  startDate: string;
  endDate: string;
  locksByDate: Record<string, PureDualChairLocks>;
  fetchedAt: number;
}

const DEFAULT_RANGE_TTL_MS = 5 * 60 * 1000;
const SESSION_STORAGE_PREFIX = 'beblush_admin_range_v1:';
const LOCK_STORAGE_PREFIX = 'beblush_admin_locks_v1:';

const rangeCache = new Map<string, CachedRangeEntry>();
const lockRangeCache = new Map<string, CachedSlotLocksRangeEntry>();
let totalRangeFetchReads = 0;

function makeRangeKey(startDate: string, endDate: string): string {
  return `${startDate}..${endDate}`;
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

function readCachedEntry<T extends { fetchedAt: number }>(
  memMap: Map<string, T>,
  storagePrefix: string,
  key: string,
  ttlMs: number,
  isValid: (val: unknown) => val is T
): T | null {
  const now = Date.now();
  const inMem = memMap.get(key);
  if (inMem && now - inMem.fetchedAt <= ttlMs) {
    return inMem;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(`${storagePrefix}${key}`);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValid(parsed) && now - parsed.fetchedAt <= ttlMs) {
          memMap.set(key, parsed);
          return parsed;
        }
      }
    } catch {
      // Ignore corrupt sessionStorage entry
    }
  }
  return null;
}

function writeCachedEntry<T>(
  memMap: Map<string, T>,
  storagePrefix: string,
  key: string,
  entry: T
): T {
  memMap.set(key, entry);
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(`${storagePrefix}${key}`, JSON.stringify(entry));
    } catch {
      // Ignore quota errors
    }
  }
  return entry;
}

function invalidateCacheMap<T extends { startDate: string; endDate: string }>(
  memMap: Map<string, T>,
  storagePrefix: string,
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

  if (typeof window === 'undefined') return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (!k || !k.startsWith(storagePrefix)) continue;
      if (!targetDate) {
        keysToDelete.push(k);
        continue;
      }
      const suffix = k.slice(storagePrefix.length);
      const [start, end] = suffix.split('..');
      if (!start || !end || (targetDate >= start && targetDate <= end)) {
        keysToDelete.push(k);
      }
    }
    keysToDelete.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export function getCachedBookingsRange(
  startDate: string,
  endDate: string,
  ttlMs: number = DEFAULT_RANGE_TTL_MS
): CachedRangeEntry | null {
  return readCachedEntry(
    rangeCache,
    SESSION_STORAGE_PREFIX,
    makeRangeKey(startDate, endDate),
    ttlMs,
    (v): v is CachedRangeEntry =>
      Boolean(v && typeof v === 'object' && Array.isArray((v as CachedRangeEntry).bookings))
  );
}

export function setCachedBookingsRange(
  startDate: string,
  endDate: string,
  bookings: BookingRecord[],
  countAsServerRead = false
): CachedRangeEntry {
  const key = makeRangeKey(startDate, endDate);
  if (countAsServerRead) {
    totalRangeFetchReads += bookings.length;
  }
  return writeCachedEntry(rangeCache, SESSION_STORAGE_PREFIX, key, {
    key,
    startDate,
    endDate,
    bookings: bookings.map(serializeBookingForCache),
    fetchedAt: Date.now(),
  });
}

export function invalidateAdminBookingCache(targetDate?: string): void {
  invalidateCacheMap(rangeCache, SESSION_STORAGE_PREFIX, targetDate);
}

export function getCachedSlotLocksRange(
  startDate: string,
  endDate: string,
  ttlMs: number = DEFAULT_RANGE_TTL_MS
): CachedSlotLocksRangeEntry | null {
  return readCachedEntry(
    lockRangeCache,
    LOCK_STORAGE_PREFIX,
    makeRangeKey(startDate, endDate),
    ttlMs,
    (v): v is CachedSlotLocksRangeEntry =>
      Boolean(
        v &&
          typeof v === 'object' &&
          (v as CachedSlotLocksRangeEntry).locksByDate &&
          typeof (v as CachedSlotLocksRangeEntry).locksByDate === 'object'
      )
  );
}

export function setCachedSlotLocksRange(
  startDate: string,
  endDate: string,
  locksByDate: Record<string, PureDualChairLocks>
): CachedSlotLocksRangeEntry {
  const key = makeRangeKey(startDate, endDate);
  return writeCachedEntry(lockRangeCache, LOCK_STORAGE_PREFIX, key, {
    key,
    startDate,
    endDate,
    locksByDate,
    fetchedAt: Date.now(),
  });
}

export function invalidateAdminSlotLocksCache(targetDate?: string): void {
  invalidateCacheMap(lockRangeCache, LOCK_STORAGE_PREFIX, targetDate);
}

export function getAdminCacheStats(): {
  cachedRangesCount: number;
  cachedLockRangesCount: number;
  totalRangeFetchReads: number;
} {
  return {
    cachedRangesCount: rangeCache.size,
    cachedLockRangesCount: lockRangeCache.size,
    totalRangeFetchReads,
  };
}
