import React from 'react';
import { RefreshCw, UserPlus } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, DataFreshnessIndicator } from '../../components/ui';
import type { DataFreshnessState } from '../../types';
import { getCustomersCopy } from './customersI18n';

interface CustomerHeaderProps {
  lang: PortalLanguage;
  freshnessState: DataFreshnessState;
  lastSyncedAtMs: number | null;
  onRefresh: () => void;
  onAddCustomer: () => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  lang,
  freshnessState,
  lastSyncedAtMs,
  onRefresh,
  onAddCustomer,
}) => {
  const copy = getCustomersCopy(lang);

  return (
    <AdminCard className="p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-[#172421] tracking-tight">
            {copy.title}
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">{copy.subtitle}</p>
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
            variant="primary"
            size="sm"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={onAddCustomer}
          >
            {copy.addCustomer}
          </AdminButton>
        </div>
      </div>
    </AdminCard>
  );
};
