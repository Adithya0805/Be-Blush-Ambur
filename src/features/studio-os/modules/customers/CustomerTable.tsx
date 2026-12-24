import React from 'react';
import { Eye, Plus, Star } from 'lucide-react';
import { formatPrettyDate, getChairLabel } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminErrorState,
  AdminSkeleton,
  AdminStatusBadge,
} from '../../components/ui';
import type { CustomerCrmRow } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerTableProps {
  lang: PortalLanguage;
  rows: CustomerCrmRow[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onViewProfile: (row: CustomerCrmRow) => void;
  onRebook: (row: CustomerCrmRow) => void;
}

export const CustomerTable: React.FC<CustomerTableProps> = ({
  lang,
  rows,
  loading,
  error,
  onRetry,
  onViewProfile,
  onRebook,
}) => {
  const copy = getCustomersCopy(lang);

  if (loading && rows.length === 0) {
    return (
      <AdminCard>
        <AdminSkeleton rows={6} />
      </AdminCard>
    );
  }

  if (error) {
    return (
      <AdminErrorState
        title={copy.table.errorTitle}
        message={error}
        onRetry={onRetry}
        retryLabel={copy.table.retry}
      />
    );
  }

  if (rows.length === 0) {
    return (
      <AdminCard>
        <AdminEmptyState title={copy.table.emptyTitle} description={copy.table.emptyBody} />
      </AdminCard>
    );
  }

  return (
    <AdminCard className="p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#F6F7F5] border-b border-[#E2E8E5] sticky top-0 z-10">
            <tr className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <th className="px-4 py-3">{copy.table.customer}</th>
              <th className="px-4 py-3">{copy.table.phone}</th>
              <th className="px-4 py-3">{copy.table.lastVisit}</th>
              <th className="px-4 py-3">{copy.table.visits}</th>
              <th className="px-4 py-3">{copy.table.estValue}</th>
              <th className="px-4 py-3">{copy.table.preferred}</th>
              <th className="px-4 py-3">{copy.table.classification}</th>
              <th className="px-4 py-3 text-right">{copy.table.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E5] text-sm">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[#F6F7F5]/60 transition-colors">
                <td className="px-4 py-3 max-w-[180px]">
                  <div className="font-semibold text-[#172421] truncate">{r.name}</div>
                  {r.tags.length > 0 && (
                    <div className="text-[11px] text-[#64748B] truncate">
                      {r.tags.slice(0, 3).join(' · ')}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs font-mono text-[#172421]">
                  {r.phoneDisplay}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-[#64748B]">
                  {r.lastCompletedDate
                    ? formatPrettyDate(r.lastCompletedDate, lang)
                    : copy.table.noVisitYet}
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#172421] tabular-nums">
                  {r.completedVisitsInPeriod}
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#0B3D2E] tabular-nums">
                  ₹{r.estimatedCompletedValueInr.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-xs text-[#64748B]">
                  {getChairLabel(r.preferredChair, lang)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex flex-wrap gap-1">
                    {r.vip && (
                      <AdminStatusBadge
                        tone="gold"
                        label={copy.classifications.vip}
                        icon={<Star className="w-3 h-3" />}
                      />
                    )}
                    {r.completedVisitsInPeriod >= 2 && (
                      <AdminStatusBadge tone="info" label={copy.classifications.repeat} />
                    )}
                    {r.followUpEligible && (
                      <AdminStatusBadge tone="warning" label={copy.classifications.followup} />
                    )}
                    {!r.vip && r.completedVisitsInPeriod < 2 && !r.followUpEligible && (
                      <AdminStatusBadge tone="neutral" label={copy.classifications.regular} />
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <AdminButton
                      variant="outline"
                      size="sm"
                      icon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => onViewProfile(r)}
                    >
                      {copy.table.viewProfile}
                    </AdminButton>
                    <AdminButton
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() => onRebook(r)}
                    >
                      {copy.table.rebook}
                    </AdminButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
};
