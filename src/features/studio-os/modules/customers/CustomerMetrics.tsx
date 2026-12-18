import React from 'react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import type { CustomerMetricsSnapshot } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerMetricsProps {
  lang: PortalLanguage;
  metrics: CustomerMetricsSnapshot;
  lookbackDays: number;
  loading: boolean;
  hasError: boolean;
}

export const CustomerMetrics: React.FC<CustomerMetricsProps> = ({
  lang,
  metrics,
  lookbackDays,
  loading,
  hasError,
}) => {
  const copy = getCustomersCopy(lang);
  const fallback = loading ? '…' : hasError ? copy.metrics.unavailable : '—';

  const cards = [
    {
      id: 'saved',
      label: copy.metrics.saved,
      val:
        metrics.isDataReady && metrics.savedCustomersTotal !== null
          ? String(metrics.savedCustomersTotal)
          : fallback,
      tone: 'text-[#0B3D2E]',
    },
    {
      id: 'repeat',
      label: copy.metrics.repeat,
      val:
        metrics.isDataReady && metrics.repeatCustomersCount !== null
          ? String(metrics.repeatCustomersCount)
          : fallback,
      tone: 'text-[#2563EB]',
    },
    {
      id: 'vip',
      label: copy.metrics.vip,
      val:
        metrics.isDataReady && metrics.vipCustomersCount !== null
          ? String(metrics.vipCustomersCount)
          : fallback,
      tone: 'text-[#B45309]',
    },
    {
      id: 'followup',
      label: copy.metrics.followup,
      val:
        metrics.isDataReady && metrics.followUpSuggestedCount !== null
          ? String(metrics.followUpSuggestedCount)
          : fallback,
      tone: 'text-[#15803D]',
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c) => (
          <AdminCard key={c.id} className="px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">{c.label}</span>
            <span className={`text-lg font-semibold tabular-nums ${c.tone}`}>{c.val}</span>
          </AdminCard>
        ))}
      </div>
      {metrics.isDataReady && metrics.savedCustomersTotal !== null && (
        <p className="text-[11px] text-[#64748B] px-1">
          {copy.metrics.scopeHint(
            lookbackDays,
            metrics.pageRowCount,
            metrics.savedCustomersTotal,
            metrics.isBookingsTruncated
          )}
        </p>
      )}
    </div>
  );
};
