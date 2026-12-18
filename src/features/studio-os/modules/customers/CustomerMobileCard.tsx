import React from 'react';
import { Eye, Plus, Star } from 'lucide-react';
import { formatPrettyDate } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminStatusBadge } from '../../components/ui';
import type { CustomerCrmRow } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerMobileCardProps {
  lang: PortalLanguage;
  row: CustomerCrmRow;
  onViewProfile: (row: CustomerCrmRow) => void;
  onRebook: (row: CustomerCrmRow) => void;
}

export const CustomerMobileCard: React.FC<CustomerMobileCardProps> = ({
  lang,
  row,
  onViewProfile,
  onRebook,
}) => {
  const copy = getCustomersCopy(lang);

  return (
    <AdminCard className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#172421] truncate">{row.name}</h3>
          <p className="text-xs font-mono text-[#64748B]">{row.phoneDisplay}</p>
        </div>
        <div className="flex flex-wrap gap-1 justify-end">
          {row.vip && (
            <AdminStatusBadge
              tone="gold"
              label={copy.classifications.vip}
              icon={<Star className="w-3 h-3" />}
            />
          )}
          {row.followUpEligible && (
            <AdminStatusBadge tone="warning" label={copy.classifications.followup} />
          )}
          {!row.vip && !row.followUpEligible && (
            <AdminStatusBadge
              tone={row.completedVisitsInPeriod >= 2 ? 'info' : 'neutral'}
              label={
                row.completedVisitsInPeriod >= 2
                  ? copy.classifications.repeat
                  : copy.classifications.regular
              }
            />
          )}
        </div>
      </div>

      <p className="text-xs text-[#64748B]">
        {copy.table.lastVisit}:{' '}
        <span className="font-medium text-[#172421]">
          {row.lastCompletedDate
            ? formatPrettyDate(row.lastCompletedDate, lang)
            : copy.table.noVisitYet}
        </span>
      </p>

      <div className="flex flex-wrap gap-2">
        <AdminButton
          variant="outline"
          size="sm"
          icon={<Eye className="w-3.5 h-3.5" />}
          onClick={() => onViewProfile(row)}
        >
          {copy.table.viewProfile}
        </AdminButton>
        <AdminButton
          variant="primary"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={() => onRebook(row)}
        >
          {copy.table.rebook}
        </AdminButton>
      </div>
    </AdminCard>
  );
};
