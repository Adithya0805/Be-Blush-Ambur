import React, { useMemo, useState } from 'react';
import {
  BellPlus,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Lock,
  MessageCircle,
  Phone,
  Plus,
  Scissors,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  buildOwnerWaitlistReplyUrl,
  ChairId,
  DualChairDateLocksMap,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  formatWaitlistWindowLabel,
  getBookingSlotCount,
  getChairLabel,
  isSlotLockExpired,
  WaitlistRequestRecord,
} from '../../lib/bookingService';
import {
  formatChairWindowLabel,
  getChairHoursFromSettings,
  useStudioSettings,
} from '../../lib/studioSettings';
import { getAdminCopy } from './adminI18n';

interface AdminTodayTabProps {
  lang: PortalLanguage;
  todayStr: string;
  bookings: BookingRecord[];
  loadingBookings: boolean;
  bookingsError: string;
  todayDualLocks: DualChairDateLocksMap;
  waitlist: WaitlistRequestRecord[];
  busyBookingId: string | null;
  waitlistBusyId: string | null;
  togglingKey: string | null;
  onConfirmBooking: (booking: BookingRecord) => void;
  onRequestRejectBooking: (booking: BookingRecord) => void;
  onRequestCancelBooking: (booking: BookingRecord) => void;
  onCompleteBooking: (booking: BookingRecord) => void;
  onToggleChairHour: (chairId: ChairId, hour: number) => void;
  onOpenWalkIn: (waitlistTarget?: WaitlistRequestRecord | null) => void;
  onWaitlistContacted: (req: WaitlistRequestRecord) => void;
  onRequestDismissWaitlist: (req: WaitlistRequestRecord) => void;
}

type TodayChairFilter = 'all' | ChairId;
type TodayStatusScope = 'active' | 'done' | 'all';

function formatClockTime(ms: number | null | undefined, lang: PortalLanguage): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getStatusBadgeStyle(status: BookingRecord['status'], holdExpired: boolean): string {
  if (status === 'confirmed') return 'bg-secondary-container text-secondary';
  if (status === 'held') {
    return holdExpired
      ? 'bg-error-container text-error'
      : 'bg-[#f7eccd] text-[#7d5f1c]';
  }
  if (status === 'completed') return 'bg-primary-fixed/60 text-primary';
  return 'bg-error-container/70 text-error';
}

export const AdminTodayTab: React.FC<AdminTodayTabProps> = ({
  lang,
  todayStr,
  bookings,
  loadingBookings,
  bookingsError,
  todayDualLocks,
  waitlist,
  busyBookingId,
  waitlistBusyId,
  togglingKey,
  onConfirmBooking,
  onRequestRejectBooking,
  onRequestCancelBooking,
  onCompleteBooking,
  onToggleChairHour,
  onOpenWalkIn,
  onWaitlistContacted,
  onRequestDismissWaitlist,
}) => {
  const t = getAdminCopy(lang);
  const studioSettings = useStudioSettings();
  const [chairFilter, setChairFilter] = useState<TodayChairFilter>('all');
  const [statusScope, setStatusScope] = useState<TodayStatusScope>('active');
  const [showQuickLocks, setShowQuickLocks] = useState(false);

  const liveSalonHours = useMemo(
    () => getChairHoursFromSettings(studioSettings, 'salon'),
    [studioSettings]
  );
  const liveBridalHours = useMemo(
    () => getChairHoursFromSettings(studioSettings, 'bridal'),
    [studioSettings]
  );

  const nowMs = Date.now();

  const pendingHolds = useMemo(() => {
    return bookings
      .filter((b) => b.status === 'held')
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.hour - b.hour;
      });
  }, [bookings]);

  const todayBookings = useMemo(() => {
    return bookings
      .filter((b) => b.date === todayStr)
      .sort((a, b) => {
        if (a.hour !== b.hour) return a.hour - b.hour;
        return (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0);
      });
  }, [bookings, todayStr]);

  const filteredTodayBookings = useMemo(() => {
    return todayBookings.filter((b) => {
      if (chairFilter !== 'all' && b.chairId !== chairFilter) return false;
      if (statusScope === 'active' && b.status !== 'held' && b.status !== 'confirmed') return false;
      if (
        statusScope === 'done' &&
        b.status !== 'completed' &&
        b.status !== 'rejected' &&
        b.status !== 'cancelled'
      ) {
        return false;
      }
      return true;
    });
  }, [todayBookings, chairFilter, statusScope]);

  const activeWaitlist = useMemo(() => {
    return waitlist.filter((w) => w.status === 'waiting' || w.status === 'contacted');
  }, [waitlist]);

  const metrics = useMemo(() => {
    const salonSet = new Set(liveSalonHours);
    const bridalSet = new Set(liveBridalHours);
    const activeSalonCount = Object.values(todayDualLocks.salon).filter(
      (lock) => salonSet.has(lock.hour) && !isSlotLockExpired(lock, nowMs)
    ).length;
    const activeBridalCount = Object.values(todayDualLocks.bridal).filter(
      (lock) => bridalSet.has(lock.hour) && !isSlotLockExpired(lock, nowMs)
    ).length;
    const salonFree = Math.max(0, liveSalonHours.length - activeSalonCount);
    const bridalFree = Math.max(0, liveBridalHours.length - activeBridalCount);
    const todayVisits = todayBookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'completed'
    ).length;
    return {
      salonFree,
      bridalFree,
      pendingCount: pendingHolds.length,
      todayVisits,
    };
  }, [todayDualLocks, todayBookings, pendingHolds.length, nowMs, liveSalonHours, liveBridalHours]);

  const renderStatusLabel = (b: BookingRecord, holdExpired: boolean) => {
    if (b.status === 'held') return holdExpired ? t.expiredTag : t.heldTag;
    if (b.status === 'confirmed') return t.confirmedTag;
    if (b.status === 'completed') return t.completedTag;
    if (b.status === 'rejected') return t.rejectedTag;
    return t.cancelledTag;
  };

  return (
    <div className="space-y-6">
      {/* 2x2 Phone-First KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4">
          <span className="text-xs font-medium text-on-surface-variant block">
            {t.salonOpenToday}
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-serif-display text-2xl sm:text-3xl font-bold text-secondary">
              {metrics.salonFree}
            </span>
            <span className="text-xs text-on-surface-variant">/ {liveSalonHours.length}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant mt-0.5 block">
            {formatChairWindowLabel(studioSettings.salonOpenHour, studioSettings.salonCloseHour)}
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-[#d6ad45]/45 rounded-2xl p-4">
          <span className="text-xs font-medium text-on-surface-variant block">
            {t.bridalOpenToday}
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8c6b1c]">
              {metrics.bridalFree}
            </span>
            <span className="text-xs text-on-surface-variant">/ {liveBridalHours.length}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant mt-0.5 block">
            {formatChairWindowLabel(studioSettings.bridalOpenHour, studioSettings.bridalCloseHour)} ({t.muhurthamTag})
          </span>
        </div>

        <div
          className={`rounded-2xl p-4 border ${
            metrics.pendingCount > 0
              ? 'bg-[#fbf6e9] border-[#d6ad45]'
              : 'bg-surface-container-lowest border-outline-variant/35'
          }`}
        >
          <span className="text-xs font-medium text-on-surface-variant block">
            {t.pendingRequests}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-primary mt-1.5 block">
            {metrics.pendingCount}
          </span>
          <span className="text-[11px] text-on-surface-variant mt-0.5 block">
            {t.heldTag}
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4">
          <span className="text-xs font-medium text-on-surface-variant block">
            {t.todayVisits}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-on-surface mt-1.5 block">
            {metrics.todayVisits}
          </span>
          <span className="text-[11px] text-on-surface-variant mt-0.5 block">
            {formatPrettyDate(todayStr, lang)}
          </span>
        </div>
      </div>

      {bookingsError && (
        <div role="alert" className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30">
          {bookingsError}
        </div>
      )}

      {/* 1. URGENT QUEUE: PENDING REQUESTS */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-outline-variant/25 flex items-center justify-between gap-3 bg-[#fbf6e9]/55">
          <div>
            <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
              {t.pendingSectionTitle} ({pendingHolds.length})
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t.pendingSectionHint}</p>
          </div>
        </div>

        {loadingBookings && pendingHolds.length === 0 ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">...</div>
        ) : pendingHolds.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm font-semibold text-on-surface">{t.noPendingTitle}</p>
            <p className="text-xs text-on-surface-variant mt-1">{t.noPendingHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {pendingHolds.map((booking) => {
              const isBusy = busyBookingId === booking.id;
              const slotCount = getBookingSlotCount(booking);
              const holdExpired =
                typeof booking.expiresAtMs === 'number' && booking.expiresAtMs <= nowMs;
              const expiryClock = formatClockTime(booking.expiresAtMs, lang);
              const isForToday = booking.date === todayStr;

              return (
                <div
                  key={booking.id}
                  className={`p-4 sm:p-5 space-y-3.5 ${
                    holdExpired ? 'bg-error-container/25' : 'bg-[#fbf6e9]/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span
                      className={`px-2.5 py-1 rounded-full font-semibold ${getStatusBadgeStyle(
                        booking.status,
                        holdExpired
                      )}`}
                    >
                      {renderStatusLabel(booking, holdExpired)}
                    </span>
                    <span className="font-mono font-semibold text-primary">
                      {booking.referenceCode}
                    </span>
                    <span
                      className={`font-semibold ${
                        booking.chairId === 'bridal' ? 'text-[#8c6b1c]' : 'text-[#003b35]'
                      }`}
                    >
                      {getChairLabel(booking.chairId, lang)}
                      {booking.hour < 9 ? ` · ${t.muhurthamTag}` : ''}
                    </span>
                    <span className="font-semibold text-on-surface">
                      {isForToday ? (lang === 'ta' ? 'இன்று' : 'Today') : formatPrettyDate(booking.date, lang)} ·{' '}
                      {formatSlotRange(booking.hour, slotCount)}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base sm:text-lg font-semibold text-on-surface">
                        {booking.customerName}
                      </h3>
                      <span className="text-xs font-semibold text-primary tabular-nums">
                        {booking.priceLabel} · {t.payAtStudio}
                      </span>
                    </div>
                    <p className="text-sm text-on-surface-variant mt-0.5">
                      {booking.serviceName} · ~{formatDurationCompact(booking.estimatedMinutes)}
                    </p>
                    {booking.notes && (
                      <p className="text-xs text-on-surface-variant italic mt-1">
                        {t.notePrefix} {booking.notes}
                      </p>
                    )}
                    {expiryClock && (
                      <p
                        className={`text-xs mt-1.5 tabular-nums ${
                          holdExpired ? 'text-error font-semibold' : 'text-on-surface-variant'
                        }`}
                      >
                        {holdExpired
                          ? `${t.holdExpiredAt} ${expiryClock}. ${t.holdExpiredWarn}`
                          : `${t.holdActiveUntil} ${expiryClock}`}
                      </p>
                    )}
                  </div>

                  {/* Phone-First Large Touch Action Buttons */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onConfirmBooking(booking)}
                      className="min-h-[48px] px-5 py-3 rounded-xl bg-secondary hover:bg-on-secondary-fixed-variant text-on-secondary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.confirmBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRequestRejectBooking(booking)}
                      className="min-h-[48px] px-4 py-3 rounded-xl bg-surface-container hover:bg-error-container hover:text-error text-on-surface text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{t.rejectBtn}</span>
                    </button>

                    <a
                      href={`tel:+${booking.customerPhone}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-1.5 tabular-nums"
                    >
                      <Phone className="w-4 h-4 text-primary" />
                      <span>+{booking.customerPhone}</span>
                    </a>

                    <a
                      href={buildOwnerDecisionWhatsAppUrl('confirmed', booking)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40 text-secondary text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{t.whatsappBtn}</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. TODAY'S DUAL-CHAIR SCHEDULE */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-outline-variant/25 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
                {t.todayScheduleTitle} ({todayBookings.length})
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">{t.todayScheduleHint}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenWalkIn(null)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t.walkInCta}</span>
            </button>
          </div>

          {/* Phone-friendly Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {(['active', 'done', 'all'] as TodayStatusScope[]).map((scope) => (
              <button
                key={scope}
                type="button"
                onClick={() => setStatusScope(scope)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  statusScope === scope
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {scope === 'active'
                  ? t.filterActive
                  : scope === 'done'
                  ? t.filterDone
                  : t.filterAll}
              </button>
            ))}

            <span className="text-outline-variant hidden sm:inline" aria-hidden="true">
              |
            </span>

            {(['all', 'salon', 'bridal'] as TodayChairFilter[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChairFilter(ch)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  chairFilter === ch
                    ? 'bg-[#002823] text-[#e6c770]'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {ch === 'all' ? t.allChairs : getChairLabel(ch, lang)}
              </button>
            ))}
          </div>
        </div>

        {loadingBookings && todayBookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">...</div>
        ) : filteredTodayBookings.length === 0 ? (
          <div className="p-8 text-center">
            <CalendarCheck className="w-8 h-8 text-outline mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-on-surface">{t.noTodayBookingsTitle}</p>
            <p className="text-xs text-on-surface-variant mt-1">{t.noTodayBookingsHint}</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {filteredTodayBookings.map((booking) => {
              const isBusy = busyBookingId === booking.id;
              const slotCount = getBookingSlotCount(booking);
              const holdExpired =
                booking.status === 'held' &&
                typeof booking.expiresAtMs === 'number' &&
                booking.expiresAtMs <= nowMs;

              return (
                <div key={booking.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1 font-bold text-on-surface bg-surface-container px-2.5 py-1 rounded-lg">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>{formatSlotRange(booking.hour, slotCount)}</span>
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full font-semibold ${getStatusBadgeStyle(
                          booking.status,
                          holdExpired
                        )}`}
                      >
                        {renderStatusLabel(booking, holdExpired)}
                      </span>
                      <span
                        className={`font-semibold ${
                          booking.chairId === 'bridal' ? 'text-[#8c6b1c]' : 'text-[#003b35]'
                        }`}
                      >
                        {getChairLabel(booking.chairId, lang)}
                      </span>
                      {booking.source !== 'online' && (
                        <span className="uppercase tracking-wider text-[10px] font-semibold text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded">
                          {booking.source === 'walkin'
                            ? t.walkInTag
                            : booking.source === 'phone'
                              ? lang === 'ta'
                                ? 'தொலைபேசி'
                                : 'Phone'
                              : booking.source === 'whatsapp'
                                ? 'WhatsApp'
                                : t.waitlistTag}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-semibold text-primary">
                      {booking.referenceCode}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-on-surface">
                        {booking.customerName}
                      </h3>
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

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                      </>
                    )}

                    {booking.status === 'confirmed' && (
                      <>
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
                          href={buildOwnerDecisionWhatsAppUrl('confirmed', booking)}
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

      {/* 3. TODAY'S QUICK SLOT LOCKS (Collapsible on mobile for low clutter) */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowQuickLocks((prev) => !prev)}
          className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-surface-container-low/40 transition-colors"
        >
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-on-surface">
              {t.quickBlocksTitle}
            </h2>
            <p className="text-xs text-on-surface-variant">{t.quickBlocksHint}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container text-xs font-semibold text-primary shrink-0">
            <span>{showQuickLocks ? t.hideQuickBlocks : t.showQuickBlocks}</span>
            {showQuickLocks ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showQuickLocks && (
          <div className="p-4 sm:p-5 border-t border-outline-variant/25 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(['salon', 'bridal'] as ChairId[]).map((chairId) => {
              const hours = chairId === 'bridal' ? liveBridalHours : liveSalonHours;
              const windowLabel =
                chairId === 'bridal'
                  ? formatChairWindowLabel(
                      studioSettings.bridalOpenHour,
                      studioSettings.bridalCloseHour
                    )
                  : formatChairWindowLabel(
                      studioSettings.salonOpenHour,
                      studioSettings.salonCloseHour
                    );
              return (
                <div
                  key={chairId}
                  className={`rounded-xl border p-4 space-y-3 ${
                    chairId === 'bridal'
                      ? 'border-[#d6ad45]/45 bg-[#fbf6e9]/45'
                      : 'border-outline-variant/35 bg-surface/60'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-outline-variant/25">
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
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {windowLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
                    {hours.map((hour) => {
                      const lock = todayDualLocks[chairId][hour];
                      const isExpiredHold = Boolean(lock && isSlotLockExpired(lock, nowMs));
                      const isBlocked = lock?.status === 'blocked';
                      const isActiveGuestSlot = Boolean(
                        lock && lock.status !== 'blocked' && !isExpiredHold
                      );
                      const isBusy = togglingKey === `${chairId}-${hour}`;

                      return (
                        <button
                          key={`${chairId}-${hour}`}
                          type="button"
                          disabled={isActiveGuestSlot || isBusy}
                          onClick={() => onToggleChairHour(chairId, hour)}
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
        )}
      </section>

      {/* 4. ACTIVE WAITLIST (TODAY ONWARD) */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-outline-variant/25">
          <h2 className="font-serif-display text-lg font-semibold text-on-surface">
            {t.waitlistTitle} ({activeWaitlist.length})
          </h2>
          <p className="text-xs text-on-surface-variant mt-0.5">{t.waitlistHint}</p>
        </div>

        {activeWaitlist.length === 0 ? (
          <div className="p-6 text-center text-xs text-on-surface-variant flex flex-col items-center gap-2">
            <BellPlus className="w-6 h-6 text-outline" />
            <span>{t.noWaitlist}</span>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {activeWaitlist.map((req) => {
              const isBusy = waitlistBusyId === req.id;
              return (
                <div key={req.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold uppercase tracking-wider text-[10px] ${
                        req.status === 'waiting'
                          ? 'bg-[#f7eccd] text-[#002823]'
                          : 'bg-secondary-container text-secondary'
                      }`}
                    >
                      {req.status}
                    </span>
                    <span className="font-semibold text-on-surface">
                      {req.date === todayStr
                        ? lang === 'ta'
                          ? 'இன்று'
                          : 'Today'
                        : formatPrettyDate(req.date, lang)}{' '}
                      · {formatWaitlistWindowLabel(req.preferredWindow, lang)}
                    </span>
                    <span className="font-semibold text-[#8c6b1c]">
                      {getChairLabel(req.chairId, lang)}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-on-surface">{req.customerName}</h3>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {req.serviceName} ({req.priceLabel}) · +{req.customerPhone}
                    </p>
                    {req.notes && (
                      <p className="text-xs text-on-surface-variant italic mt-1">
                        {t.notePrefix} {req.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={buildOwnerWaitlistReplyUrl(req)}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-secondary text-on-secondary text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.whatsappBtn}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenWalkIn(req)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.convertBtn}</span>
                    </button>
                    {req.status === 'waiting' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onWaitlistContacted(req)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container text-on-surface text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {t.contactedBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRequestDismissWaitlist(req)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low text-error text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.dismissBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
