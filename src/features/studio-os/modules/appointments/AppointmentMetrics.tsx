import React from 'react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import type { AppointmentMetricsSnapshot } from './appointmentRules';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentMetricsProps {
  lang: PortalLanguage;
  metrics: AppointmentMetricsSnapshot;
  scopeLabel: string;
  loading: boolean;
  hasError: boolean;
}

export const AppointmentMetrics: React.FC<AppointmentMetricsProps> = ({
  lang,
  metrics,
  scopeLabel,
  loading,
  hasError,
}) => {
  const copy = getAppointmentsCopy(lang);
  const fallback = loading ? '…' : hasError ? copy.metrics.unavailable : '—';

  const items = [
    {
      id: 'pending',
      label: copy.metrics.pending,
      val: metrics.isDataReady && metrics.pendingCount !== null ? String(metrics.pendingCount) : fallback,
      tone: 'text-[#D97706]',
    },
    {
      id: 'confirmed',
      label: copy.metrics.confirmed,
      val:
        metrics.isDataReady && metrics.confirmedCount !== null
          ? String(metrics.confirmedCount)
          : fallback,
      tone: 'text-[#2563EB]',
    },
    {
      id: 'completed',
      label: copy.metrics.completed,
      val:
        metrics.isDataReady && metrics.completedCount !== null
          ? String(metrics.completedCount)
          : fallback,
      tone: 'text-[#15803D]',
    },
    {
      id: 'closed',
      label: copy.metrics.closed,
      val:
        metrics.isDataReady && metrics.cancelledOrRejectedCount !== null
          ? String(metrics.cancelledOrRejectedCount)
          : fallback,
      tone: 'text-[#64748B]',
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <AdminCard key={item.id} className="px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">{item.label}</span>
            <span className={`text-lg font-semibold tabular-nums ${item.tone}`}>{item.val}</span>
          </AdminCard>
        ))}
      </div>
      <p className="text-[11px] text-[#64748B] px-1">
        {copy.metrics.scopePrefix}: {scopeLabel}
        {metrics.isDataReady && metrics.totalCount !== null
          ? ` · ${metrics.totalCount} total`
          : ''}
      </p>
    </div>
  );
};
