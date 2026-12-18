import {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
  WaitlistRequestRecord,
} from '../../../../lib/bookingService';
import { parsePriceAmountInr, shiftLocalDateStr } from '../../../../lib/customerDirectoryRules';
import {
  findHolidayForDate,
  getChairHoursFromSettings,
  StudioSettingsRecord,
} from '../../../../lib/studioSettingsRules';
import type { AdminSyncErrors } from '../../hooks/useAdminRealtime';

export type IstGreetingPeriod = 'morning' | 'afternoon' | 'evening';

export function getIstHour(nowMs: number = Date.now()): number {
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date(nowMs));
  const parsed = Number.parseInt(formatted, 10);
  if (!Number.isFinite(parsed)) return 9;
  return parsed === 24 ? 0 : parsed;
}

export function getIstGreetingPeriod(nowMs: number = Date.now()): IstGreetingPeriod {
  const hour = getIstHour(nowMs);
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Converts YYYY-MM-DD and integer IST hour (0..23) to UTC epoch milliseconds.
 */
export function istDateHourToEpochMs(dateStr: string, hour: number): number {
  const safeHour = String(Math.max(0, Math.min(23, Math.floor(hour)))).padStart(2, '0');
  const parsed = Date.parse(`${dateStr}T${safeHour}:00:00+05:30`);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isBookingHoldActive(booking: BookingRecord, nowMs: number = Date.now()): boolean {
  if (booking.status !== 'held') return false;
  if (typeof booking.expiresAtMs === 'number' && booking.expiresAtMs <= nowMs) {
    return false;
  }
  return true;
}

export interface OverviewKpiSnapshot {
  isDataReady: boolean;
  todayVisitsTotal: number | null;
  todayConfirmedCount: number | null;
  todayCompletedCount: number | null;
  pendingRequestsTotal: number | null;
  pendingTodayCount: number | null;
  pendingFutureCount: number | null;
  completedTodayCount: number | null;
  estimatedBookingValueInr: number | null;
}

export function computeOverviewKpis(params: {
  bookings: BookingRecord[];
  todayStr: string;
  nowMs?: number;
  hasLoaded: boolean;
  syncError?: string;
}): OverviewKpiSnapshot {
  const nowMs = params.nowMs ?? Date.now();
  if (!params.hasLoaded) {
    return {
      isDataReady: false,
      todayVisitsTotal: null,
      todayConfirmedCount: null,
      todayCompletedCount: null,
      pendingRequestsTotal: null,
      pendingTodayCount: null,
      pendingFutureCount: null,
      completedTodayCount: null,
      estimatedBookingValueInr: null,
    };
  }

  let todayConfirmedCount = 0;
  let todayCompletedCount = 0;
  let pendingTodayCount = 0;
  let pendingFutureCount = 0;
  let estimatedBookingValueInr = 0;

  for (const b of params.bookings) {
    if (b.date === params.todayStr) {
      if (b.status === 'confirmed') {
        todayConfirmedCount += 1;
        estimatedBookingValueInr += parsePriceAmountInr(b.priceLabel || '');
      } else if (b.status === 'completed') {
        todayCompletedCount += 1;
        estimatedBookingValueInr += parsePriceAmountInr(b.priceLabel || '');
      }
    }

    if (isBookingHoldActive(b, nowMs)) {
      if (b.date > params.todayStr) {
        pendingFutureCount += 1;
      } else if (b.date === params.todayStr) {
        pendingTodayCount += 1;
      }
    }
  }

  return {
    isDataReady: true,
    todayVisitsTotal: todayConfirmedCount + todayCompletedCount,
    todayConfirmedCount,
    todayCompletedCount,
    pendingRequestsTotal: pendingTodayCount + pendingFutureCount,
    pendingTodayCount,
    pendingFutureCount,
    completedTodayCount: todayCompletedCount,
    estimatedBookingValueInr,
  };
}

export interface HoldActionQueueItem {
  kind: 'expiring_hold' | 'pending_hold';
  id: string;
  booking: BookingRecord;
  msRemaining: number | null;
}

export interface WaitlistActionQueueItem {
  kind: 'waitlist';
  id: string;
  waitlist: WaitlistRequestRecord;
}

export interface SyncErrorActionQueueItem {
  kind: 'sync_error';
  id: string;
  source: 'bookings' | 'waitlist' | 'locks';
  message: string;
}

export type ActionQueueItem =
  | HoldActionQueueItem
  | WaitlistActionQueueItem
  | SyncErrorActionQueueItem;

export const EXPIRING_HOLD_THRESHOLD_MS = 45 * 60_000;

export function buildActionQueue(params: {
  bookings: BookingRecord[];
  waitlist: WaitlistRequestRecord[];
  syncErrors: AdminSyncErrors;
  nowMs?: number;
}): ActionQueueItem[] {
  const nowMs = params.nowMs ?? Date.now();
  const expiringHolds: HoldActionQueueItem[] = [];
  const otherHolds: HoldActionQueueItem[] = [];

  for (const b of params.bookings) {
    if (!isBookingHoldActive(b, nowMs)) continue;
    const msRemaining = typeof b.expiresAtMs === 'number' ? Math.max(0, b.expiresAtMs - nowMs) : null;
    if (msRemaining !== null && msRemaining <= EXPIRING_HOLD_THRESHOLD_MS) {
      expiringHolds.push({
        kind: 'expiring_hold',
        id: `hold_${b.id}`,
        booking: b,
        msRemaining,
      });
    } else {
      otherHolds.push({
        kind: 'pending_hold',
        id: `hold_${b.id}`,
        booking: b,
        msRemaining,
      });
    }
  }

  expiringHolds.sort((a, b) => (a.msRemaining ?? 0) - (b.msRemaining ?? 0));
  otherHolds.sort((a, b) => (b.booking.createdAtMs ?? 0) - (a.booking.createdAtMs ?? 0));

  const waitingItems: WaitlistActionQueueItem[] = params.waitlist
    .filter((w) => w.status === 'waiting')
    .map((w) => ({
      kind: 'waitlist',
      id: `wl_${w.id}`,
      waitlist: w,
    }));

  const errorItems: SyncErrorActionQueueItem[] = [];
  if (params.syncErrors.bookings) {
    errorItems.push({
      kind: 'sync_error',
      id: 'sync_err_bookings',
      source: 'bookings',
      message: params.syncErrors.bookings,
    });
  }
  if (params.syncErrors.waitlist) {
    errorItems.push({
      kind: 'sync_error',
      id: 'sync_err_waitlist',
      source: 'waitlist',
      message: params.syncErrors.waitlist,
    });
  }
  if (params.syncErrors.locks) {
    errorItems.push({
      kind: 'sync_error',
      id: 'sync_err_locks',
      source: 'locks',
      message: params.syncErrors.locks,
    });
  }

  return [...expiringHolds, ...otherHolds, ...waitingItems, ...errorItems];
}

export interface NextAppointmentInfo {
  booking: BookingRecord;
  startEpochMs: number;
  minutesRemaining: number;
}

export function findNextConfirmedAppointment(params: {
  bookings: BookingRecord[];
  todayStr: string;
  nowMs?: number;
}): NextAppointmentInfo | null {
  const nowMs = params.nowMs ?? Date.now();
  const candidates: NextAppointmentInfo[] = [];

  for (const b of params.bookings) {
    if (b.status !== 'confirmed' || b.date !== params.todayStr) continue;
    const startEpochMs = istDateHourToEpochMs(b.date, b.hour);
    if (startEpochMs <= nowMs) continue;
    candidates.push({
      booking: b,
      startEpochMs,
      minutesRemaining: Math.max(1, Math.round((startEpochMs - nowMs) / 60_000)),
    });
  }

  candidates.sort((a, b) => a.startEpochMs - b.startEpochMs);
  return candidates[0] ?? null;
}

export function buildTodaySchedule(bookings: BookingRecord[], todayStr: string): BookingRecord[] {
  return bookings
    .filter((b) => b.date === todayStr)
    .slice()
    .sort((a, b) => {
      if (a.hour !== b.hour) return a.hour - b.hour;
      return a.chairId.localeCompare(b.chairId);
    });
}

export type SlotOccupancyKind = 'past' | 'available' | 'held' | 'confirmed' | 'blocked' | 'holiday';

export interface ChairAvailabilitySummary {
  chairId: ChairId;
  operatingHours: number[];
  isHoliday: boolean;
  holidayLabel: string;
  remainingBookableHours: number;
  reservedHours: number;
  blockedHours: number;
  pastHours: number;
  capacityUtilizationPct: number;
  nextAvailableHour: number | null;
  slotStates: Array<{ hour: number; state: SlotOccupancyKind }>;
}

export function computeChairAvailability(params: {
  chairId: ChairId;
  todayStr: string;
  settings: StudioSettingsRecord;
  chairLocks: DualChairDateLocksMap[ChairId];
  nowMs?: number;
}): ChairAvailabilitySummary {
  const nowMs = params.nowMs ?? Date.now();
  const operatingHours = getChairHoursFromSettings(params.settings, params.chairId);
  const holiday = findHolidayForDate(params.settings, params.todayStr, params.chairId);
  const currentIstHour = getIstHour(nowMs);

  if (holiday) {
    return {
      chairId: params.chairId,
      operatingHours,
      isHoliday: true,
      holidayLabel: holiday.label || 'Studio Holiday',
      remainingBookableHours: 0,
      reservedHours: 0,
      blockedHours: 0,
      pastHours: 0,
      capacityUtilizationPct: 0,
      nextAvailableHour: null,
      slotStates: operatingHours.map((hour) => ({ hour, state: 'holiday' as const })),
    };
  }

  let remainingBookableHours = 0;
  let reservedHours = 0;
  let blockedHours = 0;
  let pastHours = 0;
  let nextAvailableHour: number | null = null;
  const slotStates: Array<{ hour: number; state: SlotOccupancyKind }> = [];

  for (const hour of operatingHours) {
    const lock = params.chairLocks[hour];
    const isPast = hour <= currentIstHour;

    if (lock?.status === 'blocked') {
      blockedHours += 1;
      slotStates.push({ hour, state: 'blocked' });
      continue;
    }

    if (lock?.status === 'confirmed') {
      reservedHours += 1;
      slotStates.push({ hour, state: 'confirmed' });
      continue;
    }

    if (
      lock?.status === 'held' &&
      !(typeof lock.expiresAtMs === 'number' && lock.expiresAtMs <= nowMs)
    ) {
      reservedHours += 1;
      slotStates.push({ hour, state: 'held' });
      continue;
    }

    if (isPast) {
      pastHours += 1;
      slotStates.push({ hour, state: 'past' });
      continue;
    }

    remainingBookableHours += 1;
    if (nextAvailableHour === null) {
      nextAvailableHour = hour;
    }
    slotStates.push({ hour, state: 'available' });
  }

  const totalHours = operatingHours.length;
  const capacityUtilizationPct =
    totalHours > 0 ? Math.round((reservedHours / totalHours) * 100) : 0;

  return {
    chairId: params.chairId,
    operatingHours,
    isHoliday: false,
    holidayLabel: '',
    remainingBookableHours,
    reservedHours,
    blockedHours,
    pastHours,
    capacityUtilizationPct,
    nextAvailableHour,
    slotStates,
  };
}

export interface WeeklyDayBucket {
  date: string;
  confirmed: number;
  completed: number;
  cancelled: number;
  total: number;
}

export function buildWeeklyPerformance(params: {
  bookings: BookingRecord[];
  todayStr: string;
}): { startDate: string; endDate: string; days: WeeklyDayBucket[]; maxTotal: number } {
  const startDate = shiftLocalDateStr(params.todayStr, -6);
  const buckets = new Map<string, WeeklyDayBucket>();
  for (let i = -6; i <= 0; i += 1) {
    const date = shiftLocalDateStr(params.todayStr, i);
    buckets.set(date, { date, confirmed: 0, completed: 0, cancelled: 0, total: 0 });
  }

  for (const b of params.bookings) {
    const bucket = buckets.get(b.date);
    if (!bucket) continue;
    if (b.status === 'confirmed') {
      bucket.confirmed += 1;
      bucket.total += 1;
    } else if (b.status === 'completed') {
      bucket.completed += 1;
      bucket.total += 1;
    } else if (b.status === 'cancelled') {
      bucket.cancelled += 1;
      bucket.total += 1;
    }
  }

  const days = Array.from(buckets.values());
  const maxTotal = days.reduce((max, d) => Math.max(max, d.total), 0);

  return {
    startDate,
    endDate: params.todayStr,
    days,
    maxTotal,
  };
}
