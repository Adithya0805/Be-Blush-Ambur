import React from 'react';
import { CalendarCheck2, CheckCircle2, Clock, IndianRupee } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import { getOverviewCopy } from './overviewI18n';
import type { OverviewKpiSnapshot } from './overviewMetrics';

interface OverviewKpiGridProps {
  lang: PortalLanguage;
  kpis: OverviewKpiSnapshot;
  loading: boolean;
  hasSyncError: boolean;
  onOpenPending?: () => void;
  onOpenTodayVisits?: () => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const OverviewKpiGrid: React.FC<OverviewKpiGridProps> = ({
  lang,
  kpis,
  loading,
  hasSyncError,
  onOpenPending,
  onOpenTodayVisits,
}) => {
  const copy = getOverviewCopy(lang);
  const fallbackLabel = loading
    ? copy.kpis.loading
    : hasSyncError
    ? copy.kpis.unavailable
    : '—';

  const cards = [
    {
      id: 'visits',
      label: copy.kpis.todayVisits,
      value: kpis.isDataReady && kpis.todayVisitsTotal !== null ? String(kpis.todayVisitsTotal) : fallbackLabel,
      sub:
        kpis.isDataReady && kpis.todayConfirmedCount !== null && kpis.todayCompletedCount !== null
          ? copy.kpis.todayVisitsSub(kpis.todayConfirmedCount, kpis.todayCompletedCount)
          : fallbackLabel,
      icon: CalendarCheck2,
      accentClass: 'text-[#0B3D2E] bg-[#ECFDF3]',
    },
    {
      id: 'pending',
      label: copy.kpis.pendingRequests,
      value:
        kpis.isDataReady && kpis.pendingRequestsTotal !== null
          ? String(kpis.pendingRequestsTotal)
          : fallbackLabel,
      sub:
        kpis.isDataReady && kpis.pendingTodayCount !== null && kpis.pendingFutureCount !== null
          ? copy.kpis.pendingSub(kpis.pendingTodayCount, kpis.pendingFutureCount)
          : fallbackLabel,
      icon: Clock,
      accentClass:
        kpis.isDataReady && (kpis.pendingRequestsTotal ?? 0) > 0
          ? 'text-[#D97706] bg-[#FEF3C7]'
          : 'text-[#64748B] bg-[#F6F7F5]',
    },
    {
      id: 'completed',
      label: copy.kpis.completedToday,
      value:
        kpis.isDataReady && kpis.completedTodayCount !== null
          ? String(kpis.completedTodayCount)
          : fallbackLabel,
      sub: copy.kpis.completedTodaySub,
      icon: CheckCircle2,
      accentClass: 'text-[#15803D] bg-[#ECFDF3]',
    },
    {
      id: 'value',
      label: copy.kpis.estimatedValue,
      value:
        kpis.isDataReady && kpis.estimatedBookingValueInr !== null
          ? formatInr(kpis.estimatedBookingValueInr)
          : fallbackLabel,
      sub: copy.kpis.estimatedValueSub,
      icon: IndianRupee,
      accentClass: 'text-[#0B3D2E] bg-[#FAF5EB]',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Key business metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        const clickHandler =
          card.id === 'pending'
            ? onOpenPending
            : card.id === 'visits'
            ? onOpenTodayVisits
            : undefined;
        return (
          <AdminCard
            key={card.id}
            className={`p-4 flex flex-col justify-between gap-2.5 ${
              clickHandler ? 'cursor-pointer hover:border-[#0B3D2E]/40 transition-colors' : ''
            }`}
            onClick={clickHandler}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-[#64748B] leading-snug">{card.label}</p>
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.accentClass}`}
              >
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-semibold text-[#172421] tabular-nums tracking-tight">
              {card.value}
            </p>
            <p className="text-[11px] sm:text-xs text-[#64748B] leading-snug">{card.sub}</p>
          </AdminCard>
        );
      })}
    </div>
  );
};
