import React from 'react';
import { ArrowRight, CheckCircle2, Eye } from 'lucide-react';
import {
  BookingRecord,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminStatusBadge,
} from '../../components/ui';
import { canCompleteBooking } from '../appointments/appointmentRules';
import { getOverviewCopy } from './overviewI18n';

interface TodayScheduleProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  bookings: BookingRecord[];
  busyBookingId: string | null;
  onCompleteBooking: (booking: BookingRecord) => void;
  onViewBooking: (booking: BookingRecord) => void;
  onViewAllAppointments: () => void;
}

function getStatusTone(status: BookingRecord['status']) {
  if (status === 'confirmed') return 'info' as const;
  if (status === 'completed') return 'success' as const;
  if (status === 'held') return 'warning' as const;
  if (status === 'cancelled' || status === 'rejected') return 'error' as const;
  return 'neutral' as const;
}

export const TodaySchedule: React.FC<TodayScheduleProps> = ({
  lang,
  todayStr,
  nowMs,
  bookings,
  busyBookingId,
  onCompleteBooking,
  onViewBooking,
  onViewAllAppointments,
}) => {
  const copy = getOverviewCopy(lang);

  return (
    <AdminCard className="p-0 overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#172421]">{copy.schedule.title}</h3>
        <AdminButton
          variant="ghost"
          size="sm"
          icon={<ArrowRight className="w-3.5 h-3.5" />}
          onClick={onViewAllAppointments}
        >
          {copy.schedule.viewAll}
        </AdminButton>
      </div>

      {bookings.length === 0 ? (
        <div className="p-4 sm:p-5">
          <AdminEmptyState
            title={copy.schedule.emptyTitle}
            description={copy.schedule.emptyBody}
          />
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8E5]">
          {bookings.map((b) => {
            const slotRange = formatSlotRange(b.hour, getBookingSlotCount(b));
            const statusLabel =
              copy.statuses[b.status as keyof typeof copy.statuses] ?? b.status;
            return (
              <div
                key={b.id}
                className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#F6F7F5]/60 transition-colors"
              >
                <div className="min-w-0 flex items-start sm:items-center gap-3">
                  <span className="text-xs font-semibold text-[#0B3D2E] tabular-nums shrink-0 pt-0.5 sm:pt-0">
                    {slotRange}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#172421] truncate">
                        {b.customerName}
                      </span>
                      <AdminStatusBadge tone={getStatusTone(b.status)} label={statusLabel} />
                    </div>
                    <p className="text-xs text-[#64748B] truncate">
                      {b.serviceName} · {getChairLabel(b.chairId, lang)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {b.status === 'confirmed' && (
                    <AdminButton
                      variant="outline"
                      size="sm"
                      loading={busyBookingId === b.id}
                      disabled={!canCompleteBooking(b, todayStr, nowMs)}
                      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={() => onCompleteBooking(b)}
                    >
                      {copy.nextAppointment.complete}
                    </AdminButton>
                  )}
                  <AdminButton
                    variant="ghost"
                    size="sm"
                    icon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => onViewBooking(b)}
                  >
                    {copy.nextAppointment.details}
                  </AdminButton>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminCard>
  );
};
