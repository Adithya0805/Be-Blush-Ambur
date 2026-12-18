import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton } from '../../components/ui';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentPaginationProps {
  lang: PortalLanguage;
  page: number;
  pageSize: number;
  totalCount: number;
  rowCount: number;
  hasMore: boolean;
  onPageChange: (nextPage: number) => void;
}

export const AppointmentPagination: React.FC<AppointmentPaginationProps> = ({
  lang,
  page,
  pageSize,
  totalCount,
  rowCount,
  hasMore,
  onPageChange,
}) => {
  const copy = getAppointmentsCopy(lang);
  if (totalCount === 0 || rowCount === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = from + rowCount - 1;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
      <p className="text-xs font-medium text-[#64748B]">
        {copy.table.showingRange(from, to, totalCount)}
      </p>
      <div className="flex items-center gap-2">
        <AdminButton
          variant="outline"
          size="sm"
          disabled={page <= 1}
          icon={<ChevronLeft className="w-4 h-4" />}
          onClick={() => onPageChange(page - 1)}
        >
          {copy.table.prevPage}
        </AdminButton>
        <AdminButton
          variant="outline"
          size="sm"
          disabled={!hasMore}
          onClick={() => onPageChange(page + 1)}
        >
          <span>{copy.table.nextPage}</span>
          <ChevronRight className="w-4 h-4" />
        </AdminButton>
      </div>
    </div>
  );
};
