import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Lock,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Scissors,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  ChairId,
  createEmptyDualChairLocks,
  DualChairDateLocksMap,
  fetchAdminBookingsByDateRange,
  fetchAdminSlotLocksByDateRange,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  isSlotLockExpired,
  PureDualChairLocks,
  rescheduleAdminBooking,
  subscribeDateSlotLocksByChair,
} from '../../lib/bookingService';
import { getChairHoursFromSettings, useStudioSettings } from '../../lib/studioSettings';
import {
  buildMonthCalendarGrid,
  formatMonthTitle,
  getMonthRange,
  getWeekdayLabels,
  shiftMonth,
} from '../../lib/calendarHelpers';
import { getAdminCopy } from './adminI18n';

interface AdminCalendarTabProps {
  lang: PortalLanguage;
  todayStr: string;
  reloadSignal: number;
  busyBookingId: string | null;
  togglingKey: string | null;
  onConfirmBooking: (booking: BookingRecord) => void;
  onRequestRejectBooking: (booking: BookingRecord) => void;
  onRequestCancelBooking: (booking: BookingRecord) => void;
  onCompleteBooking: (booking: BookingRecord) => void;
  onToggleChairHour: (date: string, chairId: ChairId, hour: number, existingSlotKey?: string, currentlyBlocked?: boolean) => void;
  onRequestBatchChairBlock: (
    date: string,
    chairId: ChairId,
    mode: 'block_open' | 'unblock_all',
    locks: DualChairDateLocksMap[ChairId]
  ) => void;
  onOpenWalkInOnDate: (date: string, chairId?: ChairId, hour?: number | null) => void;
}

type CalendarChairFilter = 'all' | ChairId;

function parseDateParts(dateStr: string): { year: number; monthIndex0: number } {
  const [y, m] = dateStr.split('-').map(Number);
  if (y && m) return { year: y, monthIndex0: m - 1 };
  const now = new Date();
  return { year: now.getFullYear(), monthIndex0: now.getMonth() };
}

export const AdminCalendarTab: React.FC<AdminCalendarTabProps> = ({
  lang,
  todayStr,
  reloadSignal,
  busyBookingId,
  togglingKey,
  onConfirmBooking,
  onRequestRejectBooking,
  onRequestCancelBooking,
  onCompleteBooking,
  onToggleChairHour,
  onRequestBatchChairBlock,
  onOpenWalkInOnDate,
}) => {
  const t = getAdminCopy(lang);
  const studioSettings = useStudioSettings();
  const initialParts = parseDateParts(todayStr);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth0, setViewMonth0] = useState(initialParts.monthIndex0);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [chairFilter, setChairFilter] = useState<CalendarChairFilter>('all');
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  // Admin reschedule modal
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayStr);
  const [rescheduleHour, setRescheduleHour] = useState<number>(10);
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  const [monthBookings, setMonthBookings] = useState<BookingRecord[]>([]);
  const [monthLocks, setMonthLocks] = useState<Record<string, PureDualChairLocks>>({});
  const [loadingMonth, setLoadingMonth] = useState(true);
  const [monthError, setMonthError] = useState('');
  const [monthFromCache, setMonthFromCache] = useState(false);

  const [selectedDayLocks, setSelectedDayLocks] = useState<DualChairDateLocksMap>(
    createEmptyDualChairLocks()
  );

  const monthRange = useMemo(
    () => getMonthRange(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const loadMonthData = useCallback(
    async (forceRefresh = false) => {
      setLoadingMonth(true);
      setMonthError('');
      try {
        const [bookingsRes, locksRes] = await Promise.all([
          fetchAdminBookingsByDateRange(monthRange.startDate, monthRange.endDate, {
            forceRefresh,
          }),
          fetchAdminSlotLocksByDateRange(monthRange.startDate, monthRange.endDate, {
            forceRefresh,
          }),
        ]);
        setMonthBookings(bookingsRes.bookings);
        setMonthLocks(locksRes.locksByDate);
        setMonthFromCache(bookingsRes.fromCache && locksRes.fromCache);
      } catch (err) {
        setMonthError(err instanceof Error ? err.message : 'Unable to load calendar range.');
      } finally {
        setLoadingMonth(false);
      }
    },
    [monthRange.startDate, monthRange.endDate]
  );

  useEffect(() => {
    void loadMonthData(false);
  }, [loadMonthData, reloadSignal]);

  // Live slot locks listener strictly for the single selected date
  useEffect(() => {
    const unsub = subscribeDateSlotLocksByChair(selectedDate, (locks) => {
      setSelectedDayLocks(locks);
    });
    return () => unsub();
  }, [selectedDate]);

  const calendarCells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth0),
    [viewYear, viewMonth0]
  );

  const weekdays = useMemo(() => getWeekdayLabels(lang), [lang]);
  const nowMs = Date.now();

  // Summarize bookings & blocks per date for the month grid
  const daySummaryMap = useMemo(() => {
    const map: Record<
      string,
      { held: number; active: number; total: number; blockedCount: number }
    > = {};

    const ensure = (d: string) => {
      if (!map[d]) map[d] = { held: 0, active: 0, total: 0, blockedCount: 0 };
      return map[d];
    };

    for (const b of monthBookings) {
      const entry = ensure(b.date);
      entry.total += 1;
      if (b.status === 'held') {
        entry.held += 1;
      } else if (b.status === 'confirmed' || b.status === 'completed') {
        entry.active += 1;
      }
    }

    for (const [d, chairLocks] of Object.entries(monthLocks)) {
      const entry = ensure(d);
      const salonBlocked = Object.values(chairLocks.salon || {}).filter(
        (l) => l.status === 'blocked'
      ).length;
      const bridalBlocked = Object.values(chairLocks.bridal || {}).filter(
        (l) => l.status === 'blocked'
      ).length;
      entry.blockedCount += salonBlocked + bridalBlocked;
    }

    return map;
  }, [monthBookings, monthLocks]);

  const monthStats = useMemo(() => {
    const total = monthBookings.filter(
      (b) => b.status === 'held' || b.status === 'confirmed' || b.status === 'completed'
    ).length;
    const pending = monthBookings.filter((b) => b.status === 'held').length;
    const blockedDays = Object.values(daySummaryMap).filter((s) => s.blockedCount > 0).length;
    return { total, pending, blockedDays };
  }, [monthBookings, daySummaryMap]);

  const selectedDayBookings = useMemo(() => {
    return monthBookings
      .filter((b) => {
        if (b.date !== selectedDate) return false;
        if (chairFilter !== 'all' && b.chairId !== chairFilter) return false;
        return true;
      })
      .sort((a, b) => a.hour - b.hour);
  }, [monthBookings, selectedDate, chairFilter]);

  const handleShiftMonth = (delta: -1 | 1) => {
    const next = shiftMonth(viewYear, viewMonth0, delta);
    setViewYear(next.year);
    setViewMonth0(next.monthIndex0);
    const nextRange = getMonthRange(next.year, next.monthIndex0);
    if (todayStr >= nextRange.startDate && todayStr <= nextRange.endDate) {
      setSelectedDate(todayStr);
    } else {
      setSelectedDate(nextRange.startDate);
    }
  };

  const handleSelectDay = (dateStr: string, inCurrentMonth: boolean) => {
    setSelectedDate(dateStr);
    if (!inCurrentMonth) {
      const parts = parseDateParts(dateStr);
      setViewYear(parts.year);
      setViewMonth0(parts.monthIndex0);
    }
  };

  const handleJumpToday = () => {
    const parts = parseDateParts(todayStr);
    setViewYear(parts.year);
    setViewMonth0(parts.monthIndex0);
    setSelectedDate(todayStr);
  };

  const renderStatusLabel = (b: BookingRecord, holdExpired: boolean) => {
    if (b.status === 'held') return holdExpired ? t.expiredTag : t.heldTag;
    if (b.status === 'confirmed') return t.confirmedTag;
    if (b.status === 'completed') return t.completedTag;
    if (b.status === 'rejected') return t.rejectedTag;
    return t.cancelledTag;
  };

  return (
    <div className="space-y-6">
      {/* Month KPI & Cache Header */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.monthBookingsLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-on-surface mt-1 block">
            {monthStats.total}
          </span>
        </div>
        <div
          className={`rounded-2xl p-3.5 sm:p-4 border ${
            monthStats.pending > 0
              ? 'bg-[#fbf6e9] border-[#d6ad45]'
              : 'bg-surface-container-lowest border-outline-variant/35'
          }`}
        >
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.monthPendingLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-primary mt-1 block">
            {monthStats.pending}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.monthBlockedDaysLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8c6b1c] mt-1 block">
            {monthStats.blockedDays}
          </span>
        </div>
      </div>

      {monthError && (
        <div
          role="alert"
          className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30"
        >
          {monthError}
        </div>
      )}

      {/* Interactive Month Grid */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-outline-variant/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
                {t.calendarTitle}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">{t.calendarHint}</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl bg-surface-container-low p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setViewMode('month')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'month' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  {lang === 'ta' ? 'மாதம்' : 'Month'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('week')}
                  className={`px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    viewMode === 'week' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant'
                  }`}
                >
                  {lang === 'ta' ? 'வாரம்' : 'Week'}
                </button>
              </div>
              <span className="text-[11px] font-medium text-on-surface-variant hidden sm:inline">
                {monthFromCache ? t.monthCachedBadge : t.monthSyncedBadge}
              </span>
              <button
                type="button"
                onClick={() => void loadMonthData(true)}
                disabled={loadingMonth}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-primary ${loadingMonth ? 'animate-spin' : ''}`} />
                <span>{t.refreshMonth}</span>
              </button>
            </div>
          </div>

          {/* Month Navigation Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                aria-label={t.prevMonth}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 text-on-surface" />
              </button>
              <span className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface min-w-[140px] text-center">
                {formatMonthTitle(viewYear, viewMonth0, lang)}
              </span>
              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                aria-label={t.nextMonth}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-container-low hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 text-on-surface" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleJumpToday}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-fixed/60 hover:bg-primary-fixed text-primary text-xs font-semibold cursor-pointer"
            >
              {t.jumpToday}
            </button>
          </div>
        </div>

        {/* 7-Column Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-outline-variant/25 bg-surface-container-low/50">
          {weekdays.map((wd) => (
            <div
              key={wd}
              className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* 7-Column Month Cells */}
        <div className="grid grid-cols-7 divide-x divide-y divide-outline-variant/20 tabular-nums">
          {(viewMode === 'week'
            ? (() => {
                const idx = calendarCells.findIndex((c) => c.dateStr === selectedDate);
                const start = idx >= 0 ? Math.floor(idx / 7) * 7 : 0;
                return calendarCells.slice(start, start + 7);
              })()
            : calendarCells
          ).map((cell) => {
            const summary = daySummaryMap[cell.dateStr];
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === todayStr;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => handleSelectDay(cell.dateStr, cell.inCurrentMonth)}
                className={`min-h-[58px] sm:min-h-[72px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-on-primary'
                    : !cell.inCurrentMonth
                    ? 'bg-surface-container-low/35 text-on-surface-variant/50 hover:bg-surface-container-low'
                    : isToday
                    ? 'bg-[#fbf6e9]/75 text-on-surface hover:bg-[#fbf6e9]'
                    : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-low/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs sm:text-sm font-bold leading-none ${
                      isToday && !isSelected ? 'text-primary underline underline-offset-4' : ''
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {summary && summary.blockedCount > 0 && (
                    <Lock
                      className={`w-3 h-3 shrink-0 ${
                        isSelected ? 'text-[#e6c770]' : 'text-primary/70'
                      }`}
                    />
                  )}
                </div>

                {/* Compact Dots / Counts */}
                <div className="flex flex-wrap items-center gap-1 mt-1">
                  {summary && summary.held > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        isSelected
                          ? 'bg-[#e6c770] text-[#002823]'
                          : 'bg-[#f7eccd] text-[#7d5f1c]'
                      }`}
                    >
                      {summary.held}
                    </span>
                  )}
                  {summary && summary.active > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-secondary-container text-secondary'
                      }`}
                    >
                      {summary.active}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="px-4 py-2.5 bg-surface-container-low/40 border-t border-outline-variant/25 flex flex-wrap items-center gap-4 text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e6c770] inline-block" />
            <span>{t.legendPending}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" />
            <span>{t.legendConfirmed}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-primary" />
            <span>{t.legendBlocked}</span>
          </span>
        </div>
      </section>

      {/* Selected Day Header + Bookings */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-outline-variant/25 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-tertiary block">
                {t.selectedDayLabel}
              </span>
              <h3 className="font-serif-display text-xl font-semibold text-on-surface">
                {formatPrettyDate(selectedDate, lang)}
                {selectedDate === todayStr
                  ? ` (${lang === 'ta' ? 'இன்று' : 'Today'})`
                  : ''}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onOpenWalkInOnDate(selectedDate)}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t.bookOnDayCta}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'salon', 'bridal'] as CalendarChairFilter[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChairFilter(ch)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  chairFilter === ch
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {ch === 'all' ? t.allChairs : getChairLabel(ch, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Day Bookings List */}
        {selectedDayBookings.length === 0 ? (
          <div className="p-7 text-center">
            <CalendarIcon className="w-8 h-8 text-outline mx-auto mb-2" />
            <p className="text-sm font-semibold text-on-surface">{t.noDayBookingsTitle}</p>
            <p className="text-xs text-on-surface-variant mt-1">{t.noDayBookingsHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {selectedDayBookings.map((booking) => {
              const isBusy = busyBookingId === booking.id;
              const slotCount = getBookingSlotCount(booking);
              const holdExpired =
                booking.status === 'held' &&
                typeof booking.expiresAtMs === 'number' &&
                booking.expiresAtMs <= nowMs;

              return (
                <div key={booking.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-bold text-on-surface bg-surface-container px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>{formatSlotRange(booking.hour, slotCount)}</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-full font-semibold bg-surface-container-low text-on-surface">
                        {renderStatusLabel(booking, holdExpired)}
                      </span>
                      <span
                        className={`font-semibold ${
                          booking.chairId === 'bridal' ? 'text-[#8c6b1c]' : 'text-[#003b35]'
                        }`}
                      >
                        {getChairLabel(booking.chairId, lang)}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-primary">
                      {booking.referenceCode}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-base font-semibold text-on-surface">
                        {booking.customerName}
                      </h4>
                      <span className="text-xs font-semibold text-primary tabular-nums">
                        {booking.priceLabel}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                      {booking.serviceName} · ~{formatDurationCompact(booking.estimatedMinutes)}
                    </p>
                    {booking.notes && (
                      <p className="text-xs text-on-surface-variant italic mt-1">
                        {t.notePrefix} {booking.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:+${booking.customerPhone}`}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5 text-primary" />
                      <span>+{booking.customerPhone}</span>
                    </a>

                    {booking.status === 'held' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onConfirmBooking(booking)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.confirmBtn}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onRequestRejectBooking(booking)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-container hover:bg-error-container hover:text-error text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>{t.rejectBtn}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRescheduleTarget(booking);
                            setRescheduleDate(booking.date);
                            setRescheduleHour(booking.hour);
                            setRescheduleError('');
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Clock className="w-3.5 h-3.5 text-primary" />
                          <span>{lang === 'ta' ? 'நேரம் மாற்று' : 'Reschedule'}</span>
                        </button>
                      </>
                    )}

                    {booking.status === 'confirmed' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRescheduleTarget(booking);
                            setRescheduleDate(booking.date);
                            setRescheduleHour(booking.hour);
                            setRescheduleError('');
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/40 text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Clock className="w-3.5 h-3.5 text-primary" />
                          <span>{lang === 'ta' ? 'நேரம் மாற்று' : 'Reschedule'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onCompleteBooking(booking)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.completeBtn}</span>
                        </button>
                        <a
                          href={buildOwnerDecisionWhatsAppUrl('confirmed', booking, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container text-on-surface text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-secondary" />
                          <span>{t.whatsappBtn}</span>
                        </a>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onRequestCancelBooking(booking)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-error-container text-error text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {t.cancelReleaseBtn}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Day Dual-Chair Hour Slots & Bulk Controls */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-5">
        <div>
          <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
            {t.dayHoursHeading} · {formatPrettyDate(selectedDate, lang)}
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">{t.dayHoursHint}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(['salon', 'bridal'] as ChairId[])
            .filter((ch) => chairFilter === 'all' || chairFilter === ch)
            .map((chairId) => {
              const hours = getChairHoursFromSettings(studioSettings, chairId);
              const locks = selectedDayLocks[chairId];
              const blockedCount = Object.values(locks).filter(
                (l) => l.status === 'blocked'
              ).length;

              return (
                <div
                  key={chairId}
                  className={`rounded-xl border p-4 space-y-3 ${
                    chairId === 'bridal'
                      ? 'border-[#d6ad45]/45 bg-[#fbf6e9]/45'
                      : 'border-outline-variant/35 bg-surface/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant/25">
                    <span
                      className={`text-sm font-semibold inline-flex items-center gap-2 ${
                        chairId === 'bridal' ? 'text-[#8c6b1c]' : 'text-[#003b35]'
                      }`}
                    >
                      {chairId === 'bridal' ? (
                        <Crown className="w-4 h-4" />
                      ) : (
                        <Scissors className="w-4 h-4" />
                      )}
                      <span>{getChairLabel(chairId, lang)}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onRequestBatchChairBlock(selectedDate, chairId, 'block_open', locks)
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-surface-container hover:bg-primary-fixed text-primary text-[11px] font-semibold cursor-pointer"
                      >
                        {t.blockOpenDayBtn}
                      </button>
                      {blockedCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestBatchChairBlock(selectedDate, chairId, 'unblock_all', locks)
                          }
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-secondary-container text-secondary text-[11px] font-semibold cursor-pointer"
                        >
                          {t.unblockDayBtn}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                    {hours.map((hour) => {
                      const lock = locks[hour];
                      const isExpiredHold = Boolean(lock && isSlotLockExpired(lock, nowMs));
                      const isBlocked = lock?.status === 'blocked';
                      const isActiveGuestSlot = Boolean(
                        lock && lock.status !== 'blocked' && !isExpiredHold
                      );
                      const isBusy = togglingKey === `${selectedDate}-${chairId}-${hour}`;

                      return (
                        <button
                          key={`${chairId}-${hour}`}
                          type="button"
                          disabled={isActiveGuestSlot || isBusy}
                          onClick={() =>
                            onToggleChairHour(
                              selectedDate,
                              chairId,
                              hour,
                              lock?.slotKey,
                              isBlocked
                            )
                          }
                          className={`min-h-[68px] p-3 rounded-xl border text-left transition-colors flex flex-col justify-between ${
                            isActiveGuestSlot
                              ? 'bg-surface-container-low border-outline-variant/25 text-on-surface-variant cursor-not-allowed'
                              : isBlocked
                              ? 'bg-primary-fixed/35 border-primary/45 text-on-surface cursor-pointer'
                              : chairId === 'bridal' && hour < 9
                              ? 'bg-[#fbf6e9] border-[#d6ad45]/55 hover:border-primary text-on-surface cursor-pointer'
                              : 'bg-white border-outline-variant/40 hover:border-primary text-on-surface cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">{formatHourLabel(hour)}</span>
                            {isBlocked ? (
                              <Lock className="w-3.5 h-3.5 text-primary" />
                            ) : !isActiveGuestSlot ? (
                              <Unlock className="w-3.5 h-3.5 text-secondary" />
                            ) : null}
                          </div>
                          <span className="text-[11px] font-semibold mt-1.5">
                            {isBusy
                              ? t.savingLabel
                              : isBlocked
                              ? t.blockedLabel
                              : isActiveGuestSlot && lock?.status === 'held'
                              ? t.clientHoldLabel
                              : isActiveGuestSlot && lock?.status === 'confirmed'
                              ? t.confirmedSlotLabel
                              : chairId === 'bridal' && hour < 9
                              ? t.muhurthamTag
                              : t.openLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Admin Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 space-y-4 shadow-xl">
            <div>
              <h4 className="font-serif-display text-lg font-semibold text-on-surface">
                {lang === 'ta' ? 'நேரம் மாற்றுக' : 'Reschedule Booking'}
              </h4>
              <p className="text-xs text-on-surface-variant mt-1">
                {rescheduleTarget.referenceCode} · {rescheduleTarget.customerName}
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'ta' ? 'புதிய தேதி' : 'New Date'}
                </label>
                <input
                  type="date"
                  value={rescheduleDate}
                  min={todayStr}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-outline-variant/60 bg-surface text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  {lang === 'ta' ? 'புதிய நேரம்' : 'New Hour'}
                </label>
                <select
                  value={rescheduleHour}
                  onChange={(e) => setRescheduleHour(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-outline-variant/60 bg-surface text-sm"
                >
                  {getChairHoursFromSettings(studioSettings, rescheduleTarget.chairId).map((hr) => (
                    <option key={hr} value={hr}>
                      {formatHourLabel(hr)}
                    </option>
                  ))}
                </select>
              </div>
              {rescheduleError && (
                <p className="text-xs text-error" role="alert">
                  {rescheduleError}
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={rescheduleBusy}
                onClick={() => setRescheduleTarget(null)}
                className="min-h-[40px] px-4 rounded-xl bg-surface-container text-xs font-semibold text-on-surface cursor-pointer"
              >
                {lang === 'ta' ? 'ரத்து' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={rescheduleBusy}
                onClick={async () => {
                  setRescheduleBusy(true);
                  setRescheduleError('');
                  try {
                    await rescheduleAdminBooking(rescheduleTarget, rescheduleDate, rescheduleHour);
                    setRescheduleTarget(null);
                    setSelectedDate(rescheduleDate);
                    await loadMonthData(true);
                  } catch (err) {
                    setRescheduleError(
                      err instanceof Error ? err.message : 'Unable to reschedule booking.'
                    );
                  } finally {
                    setRescheduleBusy(false);
                  }
                }}
                className="min-h-[40px] px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {rescheduleBusy
                  ? lang === 'ta' ? 'சேமிக்கிறது…' : 'Saving…'
                  : lang === 'ta' ? 'மாற்றுக' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
