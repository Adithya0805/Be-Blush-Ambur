import React from 'react';
import { CalendarClock, CheckCircle2, Eye, MessageCircle, Phone } from 'lucide-react';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminEmptyState, AdminStatusBadge } from '../../components/ui';
import { canCompleteBooking } from '../appointments/appointmentRules';
import { getOverviewCopy } from './overviewI18n';
import type { NextAppointmentInfo } from './overviewMetrics';

interface NextAppointmentCardProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  nextAppointment: NextAppointmentInfo | null;
  busyBookingId: string | null;
  onCompleteBooking: (booking: BookingRecord) => void;
  onViewBooking: (booking: BookingRecord) => void;
}

export const NextAppointmentCard: React.FC<NextAppointmentCardProps> = ({
  lang,
  todayStr,
  nowMs,
  nextAppointment,
  busyBookingId,
  onCompleteBooking,
  onViewBooking,
}) => {
  const copy = getOverviewCopy(lang);

  return (
    <AdminCard className="flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#0B3D2E]" />
          <h3 className="text-base font-semibold text-[#172421]">{copy.nextAppointment.title}</h3>
        </div>
        {nextAppointment && (
          <AdminStatusBadge
            tone="gold"
            label={copy.nextAppointment.inMinutes(nextAppointment.minutesRemaining)}
          />
        )}
      </div>

      {!nextAppointment ? (
        <AdminEmptyState
          title={copy.nextAppointment.emptyTitle}
          description={copy.nextAppointment.emptyBody}
        />
      ) : (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#F6F7F5] border border-[#E2E8E5] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-semibold text-[#172421]">
                {nextAppointment.booking.customerName}
              </p>
              <span className="text-xs font-semibold text-[#0B3D2E] tabular-nums">
                {formatSlotRange(
                  nextAppointment.booking.hour,
                  getBookingSlotCount(nextAppointment.booking)
                )}
              </span>
            </div>
            <p className="text-sm text-[#172421] font-medium">
              {nextAppointment.booking.serviceName}
            </p>
            <p className="text-xs text-[#64748B]">
              {getChairLabel(nextAppointment.booking.chairId, lang)} ·{' '}
              {nextAppointment.booking.referenceCode} · {nextAppointment.booking.priceLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminButton
              variant="primary"
              size="sm"
              loading={busyBookingId === nextAppointment.booking.id}
              disabled={!canCompleteBooking(nextAppointment.booking, todayStr, nowMs)}
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
              onClick={() => onCompleteBooking(nextAppointment.booking)}
            >
              {copy.nextAppointment.complete}
            </AdminButton>
            <AdminButton
              variant="outline"
              size="sm"
              icon={<Eye className="w-3.5 h-3.5" />}
              onClick={() => onViewBooking(nextAppointment.booking)}
            >
              {copy.nextAppointment.details}
            </AdminButton>
            <a
              href={`tel:+91${nextAppointment.booking.customerPhone.replace(/\D/g, '').slice(-10)}`}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#172421] inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{copy.nextAppointment.call}</span>
            </a>
            <a
              href={buildOwnerDecisionWhatsAppUrl('confirmed', nextAppointment.booking, lang)}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{copy.nextAppointment.whatsapp}</span>
            </a>
          </div>
        </div>
      )}
    </AdminCard>
  );
};
