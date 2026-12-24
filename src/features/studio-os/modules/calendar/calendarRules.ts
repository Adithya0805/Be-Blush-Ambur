import type {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
} from '../../../../lib/bookingService';
import { getBookingSlotCount } from '../../../../lib/bookingService';
import { buildMonthCalendarGrid, shiftMonth } from '../../../../lib/calendarHelpers';
import { shiftLocalDateStr } from '../../../../lib/customerDirectoryRules';
import {
  findHolidayForDate,
  getChairHoursFromSettings,
  StudioSettingsRecord,
} from '../../../../lib/studioSettingsRules';
import { getIstHour, isBookingHoldActive } from '../overview/overviewMetrics';

export type CalendarViewMode = 'day' | 'week' | 'month' | 'agenda';
export type CalendarResourceFilter = 'all' | ChairId;

export type CalendarSlotVisualState =
  | 'available'
  | 'held'
  | 'confirmed'
  | 'completed'
  | 'blocked'
  | 'holiday'
  | 'past'
  | 'unknown';

export interface CalendarDateBounds {
  startDate: string;
  endDate: string;
  dates: string[];
}

export function getIstWeekdayIndex(dateStr: string): number {
  const dt = new Date(`${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(dt.getTime())) return 0;
  return dt.getUTCDay(); // 0=Sun..6=Sat (12:00 IST is same calendar day in UTC)
}

export function getWeekDatesFor(selectedDate: string): string[] {
  const dow = getIstWeekdayIndex(selectedDate);
  const sunday = shiftLocalDateStr(selectedDate, -dow);
  return Array.from({ length: 7 }, (_, i) => shiftLocalDateStr(sunday, i));
}

export function resolveCalendarRange(
  viewMode: CalendarViewMode,
  selectedDate: string
): CalendarDateBounds {
  if (viewMode === 'day' || viewMode === 'agenda') {
    return { startDate: selectedDate, endDate: selectedDate, dates: [selectedDate] };
  }
  if (viewMode === 'week') {
    const dates = getWeekDatesFor(selectedDate);
    return { startDate: dates[0], endDate: dates[6], dates };
  }
  const [yStr, mStr] = selectedDate.split('-');
  const year = Number.parseInt(yStr || '2026', 10);
  const monthIndex = Math.max(0, Math.min(11, (Number.parseInt(mStr || '1', 10) || 1) - 1));
  const grid = buildMonthCalendarGrid(year, monthIndex);
  const dates = grid.map((c) => c.dateStr);
  return {
    startDate: dates[0] ?? selectedDate,
    endDate: dates[dates.length - 1] ?? selectedDate,
    dates,
  };
}

export function shiftCalendarDate(
  viewMode: CalendarViewMode,
  selectedDate: string,
  direction: -1 | 1
): string {
  if (viewMode === 'day' || viewMode === 'agenda') {
    return shiftLocalDateStr(selectedDate, direction);
  }
  if (viewMode === 'week') {
    return shiftLocalDateStr(selectedDate, direction * 7);
  }
  const [yStr, mStr] = selectedDate.split('-');
  const year = Number.parseInt(yStr || '2026', 10);
  const monthIndex = Math.max(0, Math.min(11, (Number.parseInt(mStr || '1', 10) || 1) - 1));
  const shifted = shiftMonth(year, monthIndex, direction);
  return `${shifted.year}-${String(shifted.monthIndex0 + 1).padStart(2, '0')}-01`;
}

export interface TimelineSlotEntry {
  hour: number;
  state: CalendarSlotVisualState;
  booking: BookingRecord | null;
  isBookingStart: boolean;
  bookingSpan: number;
  isBlocked: boolean;
}

export function buildChairTimeline(params: {
  chairId: ChairId;
  dateStr: string;
  todayStr: string;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  locksForDate: DualChairDateLocksMap | undefined;
  dataReady: boolean;
  nowMs?: number;
}): TimelineSlotEntry[] {
  const nowMs = params.nowMs ?? Date.now();
  const operatingHours = getChairHoursFromSettings(params.settings, params.chairId);
  const holiday = findHolidayForDate(params.settings, params.dateStr, params.chairId);
  const currentIstHour = getIstHour(nowMs);
  const chairLocks = params.locksForDate?.[params.chairId] ?? {};

  const chairBookings = params.bookings.filter(
    (b) =>
      b.date === params.dateStr &&
      b.chairId === params.chairId &&
      b.status !== 'cancelled' &&
      b.status !== 'rejected'
  );

  // Map each operating hour to a booking if covered by booking [hour .. hour + slotCount - 1]
  const bookingByHour = new Map<number, BookingRecord>();
  for (const b of chairBookings) {
    const span = getBookingSlotCount(b);
    for (let offset = 0; offset < span; offset += 1) {
      const hr = b.hour + offset;
      if (!bookingByHour.has(hr)) {
        bookingByHour.set(hr, b);
      }
    }
  }

  return operatingHours.map((hour) => {
    if (!params.dataReady) {
      return {
        hour,
        state: 'unknown' as const,
        booking: null,
        isBookingStart: false,
        bookingSpan: 1,
        isBlocked: false,
      };
    }

    if (holiday) {
      return {
        hour,
        state: 'holiday' as const,
        booking: null,
        isBookingStart: false,
        bookingSpan: 1,
        isBlocked: false,
      };
    }

    const coveredBooking = bookingByHour.get(hour) ?? null;
    if (coveredBooking) {
      const isActiveHold = isBookingHoldActive(coveredBooking, nowMs);
      const state: CalendarSlotVisualState =
        coveredBooking.status === 'completed'
          ? 'completed'
          : coveredBooking.status === 'confirmed'
          ? 'confirmed'
          : isActiveHold
          ? 'held'
          : 'past';

      if (coveredBooking.status !== 'held' || isActiveHold) {
        return {
          hour,
          state,
          booking: coveredBooking,
          isBookingStart: coveredBooking.hour === hour,
          bookingSpan: getBookingSlotCount(coveredBooking),
          isBlocked: false,
        };
      }
    }

    const lock = chairLocks[hour];
    if (lock?.status === 'blocked') {
      return {
        hour,
        state: 'blocked' as const,
        booking: null,
        isBookingStart: false,
        bookingSpan: 1,
        isBlocked: true,
      };
    }

    if (lock?.status === 'confirmed') {
      return {
        hour,
        state: 'confirmed' as const,
        booking: null,
        isBookingStart: false,
        bookingSpan: 1,
        isBlocked: false,
      };
    }

    if (
      lock?.status === 'held' &&
      !(typeof lock.expiresAtMs === 'number' && lock.expiresAtMs <= nowMs)
    ) {
      return {
        hour,
        state: 'held' as const,
        booking: null,
        isBookingStart: false,
        bookingSpan: 1,
        isBlocked: false,
      };
    }

    const isPast =
      params.dateStr < params.todayStr ||
      (params.dateStr === params.todayStr && hour <= currentIstHour);

    return {
      hour,
      state: isPast ? ('past' as const) : ('available' as const),
      booking: null,
      isBookingStart: false,
      bookingSpan: 1,
      isBlocked: false,
    };
  });
}

export interface CalendarDaySummaryStats {
  dateStr: string;
  totalCount: number;
  confirmedCount: number;
  pendingCount: number;
  completedCount: number;
  bridalCount: number;
  isHoliday: boolean;
  holidayLabel: string;
}

export function summarizeCalendarDay(params: {
  dateStr: string;
  bookings: BookingRecord[];
  settings: StudioSettingsRecord;
  nowMs?: number;
}): CalendarDaySummaryStats {
  const nowMs = params.nowMs ?? Date.now();
  const holiday = findHolidayForDate(params.settings, params.dateStr);
  let totalCount = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  let completedCount = 0;
  let bridalCount = 0;

  for (const b of params.bookings) {
    if (b.date !== params.dateStr) continue;
    if (b.status === 'cancelled' || b.status === 'rejected') continue;
    if (b.status === 'held' && !isBookingHoldActive(b, nowMs)) continue;
    totalCount += 1;
    if (b.chairId === 'bridal') bridalCount += 1;
    if (b.status === 'confirmed') confirmedCount += 1;
    else if (b.status === 'completed') completedCount += 1;
    else if (b.status === 'held') pendingCount += 1;
  }

  return {
    dateStr: params.dateStr,
    totalCount,
    confirmedCount,
    pendingCount,
    completedCount,
    bridalCount,
    isHoliday: Boolean(holiday),
    holidayLabel: holiday?.label || '',
  };
}
