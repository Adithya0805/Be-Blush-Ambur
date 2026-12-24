import type {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
} from '../../../../lib/bookingService';
import { getBookingSlotCount } from '../../../../lib/bookingService';
import { shiftLocalDateStr } from '../../../../lib/customerDirectoryRules';
import {
  findHolidayForDate,
  getChairHoursFromSettings,
  StudioSettingsRecord,
} from '../../../../lib/studioSettingsRules';
import { getIstHour, isBookingHoldActive, istDateHourToEpochMs } from '../overview/overviewMetrics';

export type AppointmentDatePreset = 'today' | 'tomorrow' | 'upcoming' | 'history' | 'custom';

export interface AppointmentDateBounds {
  startDate: string;
  endDate: string;
}

export function resolvePresetDateRange(
  preset: AppointmentDatePreset,
  todayStr: string,
  customStart?: string,
  customEnd?: string
): AppointmentDateBounds {
  if (preset === 'today') {
    return { startDate: todayStr, endDate: todayStr };
  }
  if (preset === 'tomorrow') {
    const tmr = shiftLocalDateStr(todayStr, 1);
    return { startDate: tmr, endDate: tmr };
  }
  if (preset === 'upcoming') {
    return { startDate: todayStr, endDate: shiftLocalDateStr(todayStr, 30) };
  }
  if (preset === 'history') {
    return {
      startDate: shiftLocalDateStr(todayStr, -90),
      endDate: shiftLocalDateStr(todayStr, -1),
    };
  }
  const s = customStart || todayStr;
  const e = customEnd || s;
  return s <= e ? { startDate: s, endDate: e } : { startDate: e, endDate: s };
}

export function normalizePhoneSearch(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 6 && /^[\d\s+\-()]+$/.test(trimmed)) {
    return digits.slice(-10);
  }
  return trimmed;
}

export interface AppointmentMetricsSnapshot {
  isDataReady: boolean;
  pendingCount: number | null;
  confirmedCount: number | null;
  completedCount: number | null;
  cancelledOrRejectedCount: number | null;
  totalCount: number | null;
}

export function computeAppointmentMetrics(params: {
  bookings: BookingRecord[];
  nowMs?: number;
  isDataReady: boolean;
  totalCount?: number;
}): AppointmentMetricsSnapshot {
  if (!params.isDataReady) {
    return {
      isDataReady: false,
      pendingCount: null,
      confirmedCount: null,
      completedCount: null,
      cancelledOrRejectedCount: null,
      totalCount: null,
    };
  }
  const nowMs = params.nowMs ?? Date.now();
  let pendingCount = 0;
  let confirmedCount = 0;
  let completedCount = 0;
  let cancelledOrRejectedCount = 0;

  for (const b of params.bookings) {
    if (isBookingHoldActive(b, nowMs)) {
      pendingCount += 1;
    } else if (b.status === 'confirmed') {
      confirmedCount += 1;
    } else if (b.status === 'completed') {
      completedCount += 1;
    } else if (b.status === 'cancelled' || b.status === 'rejected') {
      cancelledOrRejectedCount += 1;
    }
  }

  return {
    isDataReady: true,
    pendingCount,
    confirmedCount,
    completedCount,
    cancelledOrRejectedCount,
    totalCount: params.totalCount ?? params.bookings.length,
  };
}

export function getBookingScheduledEndEpochMs(booking: BookingRecord): number {
  const slotCount = getBookingSlotCount(booking);
  const startMs = istDateHourToEpochMs(booking.date, booking.hour);
  return startMs + slotCount * 3_600_000;
}

export function canRescheduleBooking(
  booking: BookingRecord,
  nowMs: number = Date.now()
): boolean {
  if (booking.status === 'confirmed') return true;
  if (booking.status === 'held') {
    if (typeof booking.expiresAtMs === 'number' && booking.expiresAtMs <= nowMs) return false;
    return true;
  }
  return false;
}

export function canCompleteBooking(
  booking: BookingRecord,
  todayStr: string,
  nowMs: number = Date.now()
): boolean {
  if (booking.status !== 'confirmed') return false;
  if (booking.date > todayStr) return false;
  return nowMs >= getBookingScheduledEndEpochMs(booking);
}

export function getHoldMinutesRemaining(
  booking: BookingRecord,
  nowMs: number = Date.now()
): number | null {
  if (booking.status !== 'held') return null;
  if (typeof booking.expiresAtMs !== 'number') return null;
  return Math.max(0, Math.ceil((booking.expiresAtMs - nowMs) / 60_000));
}

export interface RescheduleHourOption {
  hour: number;
  available: boolean;
  reason?: 'past' | 'holiday' | 'blocked' | 'occupied' | 'insufficient_span';
}

export function evaluateRescheduleHours(params: {
  booking: BookingRecord;
  targetDate: string;
  todayStr: string;
  settings: StudioSettingsRecord;
  locksByChair: DualChairDateLocksMap;
  nowMs?: number;
}): RescheduleHourOption[] {
  const nowMs = params.nowMs ?? Date.now();
  const chairId: ChairId = params.booking.chairId;
  const operatingHours = getChairHoursFromSettings(params.settings, chairId);
  const holiday = findHolidayForDate(params.settings, params.targetDate, chairId);
  const slotCount = getBookingSlotCount(params.booking);
  const chairLocks = params.locksByChair[chairId] || {};
  const currentIstHour = getIstHour(nowMs);
  const opSet = new Set(operatingHours);

  return operatingHours.map((startHour) => {
    if (holiday) {
      return { hour: startHour, available: false, reason: 'holiday' as const };
    }
    if (params.targetDate < params.todayStr) {
      return { hour: startHour, available: false, reason: 'past' as const };
    }
    if (params.targetDate === params.todayStr && startHour <= currentIstHour) {
      return { hour: startHour, available: false, reason: 'past' as const };
    }

    for (let offset = 0; offset < slotCount; offset += 1) {
      const hr = startHour + offset;
      if (!opSet.has(hr)) {
        return { hour: startHour, available: false, reason: 'insufficient_span' as const };
      }
      const lock = chairLocks[hr];
      if (!lock) continue;
      if (lock.bookingId === params.booking.id) continue;
      if (lock.status === 'blocked') {
        return { hour: startHour, available: false, reason: 'blocked' as const };
      }
      if (lock.status === 'confirmed') {
        return { hour: startHour, available: false, reason: 'occupied' as const };
      }
      if (
        lock.status === 'held' &&
        !(typeof lock.expiresAtMs === 'number' && lock.expiresAtMs <= nowMs)
      ) {
        return { hour: startHour, available: false, reason: 'occupied' as const };
      }
    }

    return { hour: startHour, available: true };
  });
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildAppointmentsCsv(params: {
  bookings: BookingRecord[];
  scopeLabel: string;
  totalCount: number;
  includePhone?: boolean;
}): string {
  const isPartial = params.totalCount > params.bookings.length;
  const headers = [
    'Reference',
    'Date (IST)',
    'Start Hour',
    'Slots',
    'Customer Name',
    ...(params.includePhone ? ['Phone'] : []),
    'Service',
    'Resource',
    'Estimated Price',
    'Source',
    'Status',
  ];

  const lines: string[] = [];
  lines.push(
    [
      escapeCsvCell(`Scope: ${params.scopeLabel}`),
      escapeCsvCell(
        isPartial
          ? `Current-page export (${params.bookings.length} of ${params.totalCount} total matching rows)`
          : `Complete filtered export (${params.bookings.length} rows)`
      ),
    ].join(',')
  );
  lines.push(headers.map(escapeCsvCell).join(','));

  for (const b of params.bookings) {
    const row = [
      b.referenceCode,
      b.date,
      `${String(b.hour).padStart(2, '0')}:00`,
      getBookingSlotCount(b),
      b.customerName,
      ...(params.includePhone ? [b.customerPhone] : []),
      b.serviceName,
      b.chairId,
      b.priceLabel,
      b.source,
      b.status,
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
