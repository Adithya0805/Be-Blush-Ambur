import React from 'react';
import { CalendarDays, Lock, Plus, UserPlus } from 'lucide-react';
import { formatPrettyDate } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard } from '../../components/ui';
import { getOverviewCopy } from './overviewI18n';
import { getIstGreetingPeriod } from './overviewMetrics';

interface OverviewHeaderProps {
  lang: PortalLanguage;
  studioName: string;
  todayStr: string;
  nowMs: number;
  isDataReady: boolean;
  todayVisits: number | null;
  pendingCount: number | null;
  nextAppointmentLabel: string | null;
  onNewBooking: () => void;
  onBlockTime: () => void;
  onAddCustomer: () => void;
  onViewCalendar: () => void;
}

export const OverviewHeader: React.FC<OverviewHeaderProps> = ({
  lang,
  studioName,
  todayStr,
  nowMs,
  isDataReady,
  todayVisits,
  pendingCount,
  nextAppointmentLabel,
  onNewBooking,
  onBlockTime,
  onAddCustomer,
  onViewCalendar,
}) => {
  const copy = getOverviewCopy(lang);
  const period = getIstGreetingPeriod(nowMs);
  const greeting = copy.greetings[period];
  const dateDisplay = formatPrettyDate(todayStr, lang);

  return (
    <AdminCard className="border-[#E2E8E5] bg-white">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#64748B]">
            <span className="font-semibold text-[#0B3D2E]">{studioName}</span>
            <span aria-hidden="true">·</span>
            <span>{dateDisplay}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#172421] tracking-tight">
            {greeting}
          </h2>
          <p className="text-sm text-[#64748B]">
            {isDataReady && todayVisits !== null && pendingCount !== null
              ? copy.summaryReady(todayVisits, pendingCount, nextAppointmentLabel)
              : copy.summaryLoading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AdminButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={onNewBooking}
          >
            {copy.quickActions.newBooking}
          </AdminButton>
          <AdminButton
            variant="outline"
            size="sm"
            icon={<Lock className="w-4 h-4" />}
            onClick={onBlockTime}
          >
            {copy.quickActions.blockTime}
          </AdminButton>
          <AdminButton
            variant="outline"
            size="sm"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={onAddCustomer}
          >
            {copy.quickActions.addCustomer}
          </AdminButton>
          <AdminButton
            variant="ghost"
            size="sm"
            icon={<CalendarDays className="w-4 h-4" />}
            onClick={onViewCalendar}
          >
            {copy.quickActions.viewCalendar}
          </AdminButton>
        </div>
      </div>
    </AdminCard>
  );
};
