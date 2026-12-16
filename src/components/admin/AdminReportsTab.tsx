import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Crown,
  Download,
  MessageCircle,
  RefreshCw,
  Scissors,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  BookingRecord,
  fetchAdminBookingsByDateRange,
  formatPrettyDate,
  getBookingSlotCount,
  getChairLabel,
} from '../../lib/bookingService';
import { getMonthRange, shiftMonth } from '../../lib/calendarHelpers';
import { shiftLocalDateStr } from '../../lib/customerDirectoryRules';
import {
  buildBookingsReportCsv,
  buildReportSummaryWhatsAppUrl,
  computeStudioReport,
} from '../../lib/reportsRules';
import { getAdminCopy } from './adminI18n';

interface AdminReportsTabProps {
  lang: PortalLanguage;
  todayStr: string;
  reloadSignal: number;
  studioName?: string;
  whatsappNumber?: string;
  onToast: (msg: string) => void;
}

type ReportPreset = 'month' | '7d' | '30d' | 'prev_month' | 'custom';

function getReportPresetBounds(
  preset: Exclude<ReportPreset, 'custom'>,
  todayStr: string
): { startDate: string; endDate: string } {
  const [y, m] = todayStr.split('-').map(Number);
  if (preset === 'month' && y && m) {
    const mr = getMonthRange(y, m - 1);
    return { startDate: mr.startDate, endDate: mr.endDate };
  }
  if (preset === 'prev_month' && y && m) {
    const prev = shiftMonth(y, m - 1, -1);
    const mr = getMonthRange(prev.year, prev.monthIndex0);
    return { startDate: mr.startDate, endDate: mr.endDate };
  }
  if (preset === '7d') {
    return {
      startDate: shiftLocalDateStr(todayStr, -6),
      endDate: todayStr,
    };
  }
  return {
    startDate: shiftLocalDateStr(todayStr, -29),
    endDate: todayStr,
  };
}

export const AdminReportsTab: React.FC<AdminReportsTabProps> = ({
  lang,
  todayStr,
  reloadSignal,
  studioName,
  whatsappNumber,
  onToast,
}) => {
  const t = getAdminCopy(lang);
  const initialBounds = getReportPresetBounds('month', todayStr);

  const [preset, setPreset] = useState<ReportPreset>('month');
  const [appliedStart, setAppliedStart] = useState(initialBounds.startDate);
  const [appliedEnd, setAppliedEnd] = useState(initialBounds.endDate);
  const [customStart, setCustomStart] = useState(initialBounds.startDate);
  const [customEnd, setCustomEnd] = useState(initialBounds.endDate);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState('');
  const [onlyActiveDays, setOnlyActiveDays] = useState(true);

  const loadRange = useCallback(
    async (startDate: string, endDate: string, forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAdminBookingsByDateRange(startDate, endDate, {
          forceRefresh,
        });
        setBookings(res.bookings);
        setFromCache(res.fromCache);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load report bookings.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadRange(appliedStart, appliedEnd, false);
  }, [appliedStart, appliedEnd, loadRange, reloadSignal]);

  const handleSelectPreset = (nextPreset: Exclude<ReportPreset, 'custom'>) => {
    const bounds = getReportPresetBounds(nextPreset, todayStr);
    setPreset(nextPreset);
    setCustomStart(bounds.startDate);
    setCustomEnd(bounds.endDate);
    setAppliedStart(bounds.startDate);
    setAppliedEnd(bounds.endDate);
  };

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) return;
    const start = customStart <= customEnd ? customStart : customEnd;
    const end = customStart <= customEnd ? customEnd : customStart;
    setPreset('custom');
    setCustomStart(start);
    setCustomEnd(end);
    setAppliedStart(start);
    setAppliedEnd(end);
  };

  const report = useMemo(
    () => computeStudioReport(bookings, appliedStart, appliedEnd),
    [bookings, appliedStart, appliedEnd]
  );

  const whatsappSummaryUrl = useMemo(
    () =>
      buildReportSummaryWhatsAppUrl({
        report,
        whatsappNumber,
        lang,
        studioName,
      }),
    [report, whatsappNumber, lang, studioName]
  );

  const handleDownloadCsv = () => {
    const scoped = bookings.filter(
      (b) => b.date >= appliedStart && b.date <= appliedEnd
    );
    const csv = buildBookingsReportCsv(
      scoped.map((b) => ({
        date: b.date,
        hour: b.hour,
        slotCount: getBookingSlotCount(b),
        referenceCode: b.referenceCode,
        chairId: b.chairId,
        serviceName: b.serviceName,
        priceLabel: b.priceLabel,
        status: b.status,
        source: b.source,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        notes: b.notes,
      })),
      lang
    );
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `beblush-report-${appliedStart}-to-${appliedEnd}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(t.repCsvDownloadedToast);
  };

  const salonPct =
    report.activeBookings > 0
      ? Math.round((report.salonCount / report.activeBookings) * 100)
      : 50;
  const bridalPct = report.activeBookings > 0 ? 100 - salonPct : 50;

  const maxServiceRevenue = Math.max(
    1,
    ...report.topServices.map((s) => s.estimatedRevenueInr || s.count)
  );
  const maxDailyRevenue = Math.max(
    1,
    ...report.dailyBreakdown.map((d) => d.revenueInr || d.totalBookings)
  );

  const visibleDays = useMemo(
    () =>
      onlyActiveDays
        ? report.dailyBreakdown.filter((d) => d.activeBookings > 0 || d.cancelledBookings > 0)
        : report.dailyBreakdown,
    [onlyActiveDays, report.dailyBreakdown]
  );

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
              {t.reportsTitle}
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">{t.reportsHint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-on-surface-variant">
              {fromCache ? t.cacheHitBadge : t.monthSyncedBadge}
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadRange(appliedStart, appliedEnd, true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-primary ${loading ? 'animate-spin' : ''}`} />
              <span>{t.refreshData}</span>
            </button>
          </div>
        </div>

        {/* Preset Date Range Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'month', label: t.custRangeMonth },
              { id: '7d', label: t.repRange7d },
              { id: '30d', label: t.repRange30d },
              { id: 'prev_month', label: t.repRangePrevMonth },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPreset(item.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                preset === item.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPreset('custom')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              preset === 'custom'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            {t.custRangeCustom}
          </button>

          <span className="text-[11px] text-on-surface-variant ml-auto tabular-nums">
            {formatPrettyDate(appliedStart, lang)} – {formatPrettyDate(appliedEnd, lang)}
          </span>
        </div>

        {preset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-outline-variant/25">
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t.custFromDate}
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                {t.custToDate}
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleApplyCustom}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-semibold cursor-pointer"
              >
                {t.custLoadRangeBtn}
              </button>
            </div>
          </div>
        )}

        {/* Export / Share Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={bookings.length === 0}
            onClick={handleDownloadCsv}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#002823] hover:bg-[#003b35] disabled:opacity-45 text-[#e6c770] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {t.repExportCsvBtn} ({report.totalBookings})
            </span>
          </button>

          <a
            href={whatsappSummaryUrl}
            target="_blank"
            rel="noreferrer"
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#167A4B] hover:bg-[#1A8E58] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.repShareWaBtn}</span>
          </a>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30"
        >
          {error}
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-on-surface-variant">{t.repRevenueStat}</p>
          <p className="text-xl sm:text-2xl font-bold text-[#003b35] tabular-nums">
            ₹{report.estimatedRevenueInr.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-on-surface-variant tabular-nums">
            {t.repDoneSublabel} ₹{report.completedRevenueInr.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-on-surface-variant">
            {t.repActiveVisitsStat}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-on-surface tabular-nums">
            {report.activeBookings}{' '}
            <span className="text-xs font-medium text-on-surface-variant">
              / {report.totalBookings}
            </span>
          </p>
          <p className="text-[11px] text-on-surface-variant tabular-nums">
            {t.repAvgTicketSub}{' '}
            {report.averageTicketInr > 0
              ? `₹${report.averageTicketInr.toLocaleString('en-IN')}`
              : '—'}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-on-surface-variant">{t.repSourceMixStat}</p>
          <p className="text-base sm:text-lg font-bold text-on-surface tabular-nums">
            {report.sources.online} {t.repOnlineLabel}
          </p>
          <p className="text-[11px] text-on-surface-variant tabular-nums">
            {t.walkInTag}: {report.sources.walkin} · {t.waitlistTag}: {report.sources.waitlist}
          </p>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-semibold text-on-surface-variant">
            {t.repCancelledPendingStat}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[#7d5f1c] tabular-nums">
            {report.pendingHoldBookings} + {report.cancelledOrRejectedBookings}
          </p>
          <p className="text-[11px] text-on-surface-variant tabular-nums">
            {t.repCancelRateSub} {report.cancellationRatePct}%
          </p>
        </div>
      </div>

      {report.totalBookings === 0 && !loading ? (
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-8 text-center space-y-2">
          <BarChart3 className="w-8 h-8 text-on-surface-variant/60 mx-auto" />
          <p className="text-sm font-semibold text-on-surface">{t.repNoData}</p>
        </div>
      ) : (
        <>
          {/* Dual-Chair Split & Peak Hours */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Dual-Chair Split */}
            <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                  {t.repChairSplitTitle}
                </h3>
              </div>

              <div className="h-3 rounded-full overflow-hidden bg-surface-container flex">
                <div
                  className="bg-[#003b35] transition-all"
                  style={{ width: `${salonPct}%` }}
                />
                <div
                  className="bg-[#c59a38] transition-all"
                  style={{ width: `${bridalPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-surface-container-low p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#003b35]">
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{getChairLabel('salon', lang)}</span>
                  </div>
                  <p className="text-lg font-bold text-on-surface tabular-nums">
                    {report.salonCount} ({salonPct}%)
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    ₹{report.salonRevenueInr.toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="rounded-xl bg-surface-container-low p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7d5f1c]">
                    <Crown className="w-3.5 h-3.5" />
                    <span>{getChairLabel('bridal', lang)}</span>
                  </div>
                  <p className="text-lg font-bold text-on-surface tabular-nums">
                    {report.bridalCount} ({bridalPct}%)
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    ₹{report.bridalRevenueInr.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </section>

            {/* Peak Hours */}
            <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                  {t.repPeakHoursTitle}
                </h3>
              </div>

              {report.peakHours.length === 0 ? (
                <p className="text-xs text-on-surface-variant py-4 text-center">{t.repNoData}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {report.peakHours.map((slot, idx) => (
                    <div
                      key={slot.hour}
                      className={`rounded-xl p-3 border text-xs tabular-nums ${
                        idx === 0
                          ? 'bg-[#f7eccd]/70 border-[#c59a38]'
                          : 'bg-surface-container-low border-outline-variant/30'
                      }`}
                    >
                      <p className="font-bold text-on-surface">{slot.label}</p>
                      <p className="text-on-surface-variant mt-0.5">
                        {slot.count} {t.custVisitsLabel}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Top Booked Services */}
          <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                {t.repTopServicesTitle}
              </h3>
            </div>

            {report.topServices.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-3 text-center">{t.repNoData}</p>
            ) : (
              <div className="space-y-3">
                {report.topServices.map((svc) => {
                  const metric = svc.estimatedRevenueInr || svc.count;
                  const pct = Math.max(8, Math.round((metric / maxServiceRevenue) * 100));
                  return (
                    <div key={svc.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-on-surface truncate">
                          {svc.serviceName}{' '}
                          <span className="font-normal text-on-surface-variant">
                            · {getChairLabel(svc.chairId, lang)}
                          </span>
                        </span>
                        <span className="font-bold text-on-surface tabular-nums shrink-0">
                          {svc.count}× · ₹{svc.estimatedRevenueInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            svc.chairId === 'bridal' ? 'bg-[#c59a38]' : 'bg-[#003b35]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Activity Breakdown */}
          <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                {t.repDailyBreakdownTitle}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyActiveDays(true)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
                    onlyActiveDays
                      ? 'bg-[#002823] text-[#e6c770]'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  {t.repActiveDaysFilter}
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyActiveDays(false)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
                    !onlyActiveDays
                      ? 'bg-[#002823] text-[#e6c770]'
                      : 'bg-surface-container-low text-on-surface'
                  }`}
                >
                  {t.repAllDaysFilter}
                </button>
              </div>
            </div>

            {visibleDays.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-3 text-center">{t.repNoData}</p>
            ) : (
              <div className="divide-y divide-outline-variant/25 border border-outline-variant/30 rounded-xl overflow-hidden">
                {visibleDays.slice(0, 31).map((day) => {
                  const metric = day.revenueInr || day.totalBookings;
                  const barPct = Math.max(4, Math.round((metric / maxDailyRevenue) * 100));
                  return (
                    <div key={day.date} className="p-3 sm:px-4 space-y-1.5 bg-surface/35">
                      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-on-surface">
                          {formatPrettyDate(day.date, lang)}
                        </span>
                        <span className="text-on-surface-variant">
                          {day.activeBookings} {t.custVisitsLabel}
                          {day.cancelledBookings > 0
                            ? ` · ${day.cancelledBookings} ${t.cancelledTag}`
                            : ''}{' '}
                          ·{' '}
                          <strong className="text-[#003b35]">
                            ₹{day.revenueInr.toLocaleString('en-IN')}
                          </strong>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className="h-full bg-[#003b35] rounded-full"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-[11px] text-on-surface-variant">{t.repEstimateNote}</p>
          </section>
        </>
      )}
    </div>
  );
};
