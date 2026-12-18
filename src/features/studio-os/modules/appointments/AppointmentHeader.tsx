import React from 'react';
import { Download, Plus, RefreshCw } from 'lucide-react';
import { formatPrettyDate } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, DataFreshnessIndicator } from '../../components/ui';
import type { DataFreshnessState } from '../../types';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentHeaderProps {
  lang: PortalLanguage;
  todayStr: string;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  canExport: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onNewBooking: () => void;
}

export const AppointmentHeader: React.FC<AppointmentHeaderProps> = ({
  lang,
  todayStr,
  freshnessState,
  lastSyncedAtMs,
  canExport,
  onRefresh,
  onExportCsv,
  onNewBooking,
}) => {
  const copy = getAppointmentsCopy(lang);

  return (
    <AdminCard className="p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#172421] tracking-tight">
              {copy.title}
            </h2>
            <span className="text-xs font-medium text-[#64748B]">
              {formatPrettyDate(todayStr, lang)} (IST)
            </span>
          </div>
          <p className="text-sm text-[#64748B]">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DataFreshnessIndicator
            lang={lang}
            state={freshnessState}
            lastSyncedAtMs={lastSyncedAtMs}
            onRefresh={onRefresh}
          />
          <AdminButton
            variant="outline"
            size="sm"
            icon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={onRefresh}
          >
            {copy.refresh}
          </AdminButton>
          <AdminButton
            variant="outline"
            size="sm"
            disabled={!canExport}
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={onExportCsv}
          >
            {copy.exportCsv}
          </AdminButton>
          <AdminButton
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={onNewBooking}
          >
            {copy.newBooking}
          </AdminButton>
        </div>
      </div>
    </AdminCard>
  );
};
