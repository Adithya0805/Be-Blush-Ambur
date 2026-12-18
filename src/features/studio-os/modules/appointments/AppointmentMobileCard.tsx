import React from 'react';
import {
  BookingRecord,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import { AppointmentActionMenu } from './AppointmentActionMenu';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';

interface AppointmentMobileCardProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  todayStr: string;
  nowMs: number;
  busyBookingId: string | null;
  onConfirm: (b: BookingRecord) => void;
  onReject: (b: BookingRecord) => void;
  onComplete: (b: BookingRecord) => void;
  onCancel: (b: BookingRecord) => void;
  onReschedule: (b: BookingRecord) => void;
  onRebook: (b: BookingRecord) => void;
  onViewDetails: (b: BookingRecord) => void;
}

export const AppointmentMobileCard: React.FC<AppointmentMobileCardProps> = ({
  lang,
  booking,
  todayStr,
  nowMs,
  busyBookingId,
  onConfirm,
  onReject,
  onComplete,
  onCancel,
  onReschedule,
  onRebook,
  onViewDetails,
}) => {
  const slotRange = formatSlotRange(booking.hour, getBookingSlotCount(booking));

  return (
    <AdminCard className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0B3D2E] tabular-nums">
            {formatPrettyDate(booking.date, lang)} · {slotRange}
          </p>
          <h3 className="text-base font-semibold text-[#172421] truncate mt-0.5">
            {booking.customerName}
          </h3>
        </div>
        <AppointmentStatusBadge lang={lang} booking={booking} nowMs={nowMs} />
      </div>

      <p className="text-xs text-[#64748B] leading-relaxed break-words">
        {booking.serviceName} · <span className="font-semibold text-[#172421]">{booking.priceLabel}</span>
      </p>

      <AppointmentActionMenu
        lang={lang}
        booking={booking}
        todayStr={todayStr}
        nowMs={nowMs}
        busyBookingId={busyBookingId}
        compact
        onConfirm={onConfirm}
        onReject={onReject}
        onComplete={onComplete}
        onCancel={onCancel}
        onReschedule={onReschedule}
        onRebook={onRebook}
        onViewDetails={onViewDetails}
      />
    </AdminCard>
  );
};
