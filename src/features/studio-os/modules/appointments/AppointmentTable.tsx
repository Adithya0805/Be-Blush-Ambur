import React from 'react';
import {
  BookingRecord,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard, AdminEmptyState, AdminErrorState, AdminSkeleton } from '../../components/ui';
import { AppointmentActionMenu } from './AppointmentActionMenu';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentTableProps {
  lang: PortalLanguage;
  bookings: BookingRecord[];
  todayStr: string;
  nowMs: number;
  loading: boolean;
  error: string;
  busyBookingId: string | null;
  onRetry: () => void;
  onConfirm: (b: BookingRecord) => void;
  onReject: (b: BookingRecord) => void;
  onComplete: (b: BookingRecord) => void;
  onCancel: (b: BookingRecord) => void;
  onReschedule: (b: BookingRecord) => void;
  onRebook: (b: BookingRecord) => void;
  onViewDetails: (b: BookingRecord) => void;
}

export const AppointmentTable: React.FC<AppointmentTableProps> = ({
  lang,
  bookings,
  todayStr,
  nowMs,
  loading,
  error,
  busyBookingId,
  onRetry,
  onConfirm,
  onReject,
  onComplete,
  onCancel,
  onReschedule,
  onRebook,
  onViewDetails,
}) => {
  const copy = getAppointmentsCopy(lang);

  if (loading && bookings.length === 0) {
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

  if (bookings.length === 0) {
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
              <th className="px-4 py-3">{copy.table.dateTime}</th>
              <th className="px-4 py-3">{copy.table.customer}</th>
              <th className="px-4 py-3">{copy.table.service}</th>
              <th className="px-4 py-3">{copy.table.resource}</th>
              <th className="px-4 py-3">{copy.table.estPrice}</th>
              <th className="px-4 py-3">{copy.table.source}</th>
              <th className="px-4 py-3">{copy.table.status}</th>
              <th className="px-4 py-3 text-right">{copy.table.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E5] text-sm">
            {bookings.map((b) => {
              const slotRange = formatSlotRange(b.hour, getBookingSlotCount(b));
              const sourceLabel =
                copy.sources[b.source as keyof typeof copy.sources] ?? b.source;
              return (
                <tr key={b.id} className="hover:bg-[#F6F7F5]/60 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-[#172421]">
                      {formatPrettyDate(b.date, lang)}
                    </div>
                    <div className="text-xs text-[#64748B] tabular-nums">{slotRange}</div>
                  </td>
                  <td className="px-4 py-3 max-w-[180px]">
                    <div className="font-semibold text-[#172421] truncate">{b.customerName}</div>
                    <div className="text-xs font-mono text-[#64748B] truncate">
                      {b.referenceCode}
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <div className="text-[#172421] truncate" title={b.serviceName}>
                      {b.serviceName}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#64748B]">
                    {getChairLabel(b.chairId, lang)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#0B3D2E] tabular-nums">
                    {b.priceLabel}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#64748B]">
                    {sourceLabel}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <AppointmentStatusBadge lang={lang} booking={b} nowMs={nowMs} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex justify-end">
                      <AppointmentActionMenu
                        lang={lang}
                        booking={b}
                        todayStr={todayStr}
                        nowMs={nowMs}
                        busyBookingId={busyBookingId}
                        onConfirm={onConfirm}
                        onReject={onReject}
                        onComplete={onComplete}
                        onCancel={onCancel}
                        onReschedule={onReschedule}
                        onRebook={onRebook}
                        onViewDetails={onViewDetails}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
};
