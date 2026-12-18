import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  BookingRecord,
  fetchAdminBookingsByDateRange,
} from '../../../../lib/bookingService';
import { shiftLocalDateStr } from '../../../../lib/customerDirectoryRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import {
  AdminCard,
  AdminEmptyState,
  AdminErrorState,
  AdminSkeleton,
} from '../../components/ui';
import { getOverviewCopy } from './overviewI18n';
import { buildWeeklyPerformance } from './overviewMetrics';

interface WeeklyPerformanceProps {
  lang: PortalLanguage;
  todayStr: string;
  refreshNonce: number;
}

function formatShortDay(dateStr: string, lang: PortalLanguage): string {
  const parsed = new Date(`${dateStr}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return dateStr.slice(5);
  return new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(parsed);
}

export const WeeklyPerformance: React.FC<WeeklyPerformanceProps> = ({
  lang,
  todayStr,
  refreshNonce,
}) => {
  const copy = getOverviewCopy(lang);
  const [rangeBookings, setRangeBookings] = useState<BookingRecord[]>([]);
  const [isCachedRange, setIsCachedRange] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [retryCount, setRetryCount] = useState<number>(0);
  const epochRef = useRef<number>(0);

  const startDate = useMemo(() => shiftLocalDateStr(todayStr, -6), [todayStr]);

  const loadRange = useCallback(async () => {
    const epoch = ++epochRef.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminBookingsByDateRange(startDate, todayStr, {
        forceRefresh: refreshNonce > 0 || retryCount > 0,
      });
      if (epochRef.current !== epoch) return;
      setRangeBookings(res.bookings);
      setIsCachedRange(res.fromCache);
    } catch (err) {
      if (epochRef.current !== epoch) return;
      setError(err instanceof Error ? err.message : copy.weekly.errorTitle);
    } finally {
      if (epochRef.current === epoch) {
        setLoading(false);
      }
    }
  }, [startDate, todayStr, copy.weekly.errorTitle]);

  useEffect(() => {
    void loadRange();
    return () => {
      epochRef.current += 1;
    };
  }, [loadRange, refreshNonce, retryCount]);

  const summary = useMemo(
    () => buildWeeklyPerformance({ bookings: rangeBookings, todayStr }),
    [rangeBookings, todayStr]
  );

  const hasAnyAppointments = summary.days.some((d) => d.total > 0);

  return (
    <AdminCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#0B3D2E]" />
          <div>
            <h3 className="text-base font-semibold text-[#172421]">{copy.weekly.title}</h3>
            <p className="text-xs text-[#64748B]">
              {copy.weekly.rangeLabel(summary.startDate, summary.endDate)}
              {isCachedRange ? (lang === 'ta' ? ' · சேமித்த தரவு' : ' · Cached') : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-[#64748B]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#15803D]" />
            {copy.weekly.completed}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
            {copy.weekly.confirmed}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" />
            {copy.weekly.cancelled}
          </span>
        </div>
      </div>

      {loading ? (
        <AdminSkeleton rows={3} />
      ) : error ? (
        <AdminErrorState
          title={copy.weekly.errorTitle}
          message={error}
          onRetry={() => setRetryCount((n) => n + 1)}
          retryLabel={copy.weekly.retry}
        />
      ) : !hasAnyAppointments ? (
        <AdminEmptyState title={copy.weekly.emptyTitle} />
      ) : (
        <div className="grid grid-cols-7 gap-2 pt-2" role="list" aria-label={copy.weekly.title}>
          {summary.days.map((day) => {
            const max = Math.max(1, summary.maxTotal);
            const completedPct = Math.round((day.completed / max) * 100);
            const confirmedPct = Math.round((day.confirmed / max) * 100);
            const cancelledPct = Math.round((day.cancelled / max) * 100);
            const dayLabel = formatShortDay(day.date, lang);
            return (
              <div
                key={day.date}
                role="listitem"
                aria-label={`${day.date}: ${day.completed} ${copy.weekly.completed}, ${day.confirmed} ${copy.weekly.confirmed}, ${day.cancelled} ${copy.weekly.cancelled}`}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="text-[11px] font-semibold text-[#172421] tabular-nums">
                  {day.total}
                </span>
                <div className="w-full max-w-[36px] h-24 rounded-md bg-[#F6F7F5] border border-[#E2E8E5] flex flex-col justify-end overflow-hidden p-0.5 gap-0.5">
                  {day.cancelled > 0 && (
                    <div
                      className="w-full rounded-sm bg-[#DC2626]"
                      style={{ height: `${Math.max(8, cancelledPct)}%` }}
                    />
                  )}
                  {day.confirmed > 0 && (
                    <div
                      className="w-full rounded-sm bg-[#2563EB]"
                      style={{ height: `${Math.max(8, confirmedPct)}%` }}
                    />
                  )}
                  {day.completed > 0 && (
                    <div
                      className="w-full rounded-sm bg-[#15803D]"
                      style={{ height: `${Math.max(8, completedPct)}%` }}
                    />
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#64748B] truncate max-w-full">
                  {dayLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </AdminCard>
  );
};
