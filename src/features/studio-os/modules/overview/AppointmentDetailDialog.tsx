import React from 'react';
import { Check, CheckCircle2, MessageCircle, Phone, X } from 'lucide-react';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog, AdminStatusBadge } from '../../components/ui';
import { canCompleteBooking } from '../appointments/appointmentRules';
import { getOverviewCopy } from './overviewI18n';

interface AppointmentDetailDialogProps {
  lang: PortalLanguage;
  todayStr: string;
  nowMs: number;
  booking: BookingRecord | null;
  busyBookingId: string | null;
  onClose: () => void;
  onConfirmBooking: (booking: BookingRecord) => void;
  onRejectBooking: (booking: BookingRecord) => void;
  onCompleteBooking: (booking: BookingRecord) => void;
}

export const AppointmentDetailDialog: React.FC<AppointmentDetailDialogProps> = ({
  lang,
  todayStr,
  nowMs,
  booking,
  busyBookingId,
  onClose,
  onConfirmBooking,
  onRejectBooking,
  onCompleteBooking,
}) => {
  const copy = getOverviewCopy(lang);
  if (!booking) {
    return (
      <AdminDialog
        open={false}
        title={copy.details.title}
        closeLabel={copy.details.close}
        onClose={onClose}
      >
        {null}
      </AdminDialog>
    );
  }

  const slotRange = formatSlotRange(booking.hour, getBookingSlotCount(booking));
  const statusLabel =
    copy.statuses[booking.status as keyof typeof copy.statuses] ?? booking.status;
  const isBusy = busyBookingId === booking.id;
  const phoneDigits = booking.customerPhone.replace(/\D/g, '').slice(-10);

  return (
    <AdminDialog
      open={Boolean(booking)}
      title={copy.details.title}
      closeLabel={copy.details.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {booking.status === 'held' && (
              <>
                <AdminButton
                  variant="primary"
                  size="sm"
                  loading={isBusy}
                  icon={<Check className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onConfirmBooking(booking);
                    onClose();
                  }}
                >
                  {copy.actionCentre.confirm}
                </AdminButton>
                <AdminButton
                  variant="danger"
                  size="sm"
                  disabled={isBusy}
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onRejectBooking(booking);
                  }}
                >
                  {copy.actionCentre.reject}
                </AdminButton>
              </>
            )}
            {booking.status === 'confirmed' && (
              <AdminButton
                variant="primary"
                size="sm"
                loading={isBusy}
                disabled={!canCompleteBooking(booking, todayStr, nowMs)}
                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={() => {
                  onCompleteBooking(booking);
                  onClose();
                }}
              >
                {copy.nextAppointment.complete}
              </AdminButton>
            )}
          </div>
          <AdminButton variant="outline" size="sm" onClick={onClose}>
            {copy.details.close}
          </AdminButton>
        </div>
      }
    >
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.reference}</dt>
          <dd className="font-mono font-semibold text-[#172421]">{booking.referenceCode}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.status}</dt>
          <dd>
            <AdminStatusBadge
              tone={
                booking.status === 'confirmed'
                  ? 'info'
                  : booking.status === 'completed'
                  ? 'success'
                  : booking.status === 'held'
                  ? 'warning'
                  : 'error'
              }
              label={statusLabel}
            />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.customer}</dt>
          <dd className="font-semibold text-[#172421]">{booking.customerName}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.phone}</dt>
          <dd className="font-medium text-[#172421] tabular-nums">{booking.customerPhone}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.service}</dt>
          <dd className="font-medium text-[#172421] text-right">{booking.serviceName}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.dateTime}</dt>
          <dd className="font-medium text-[#172421] text-right">
            {formatPrettyDate(booking.date, lang)} · {slotRange}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.resource}</dt>
          <dd className="font-medium text-[#172421]">{getChairLabel(booking.chairId, lang)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#64748B]">{copy.details.estimatedPrice}</dt>
          <dd className="font-semibold text-[#0B3D2E]">{booking.priceLabel}</dd>
        </div>
        <div className="pt-2 border-t border-[#E2E8E5] space-y-1">
          <dt className="text-xs font-medium text-[#64748B]">{copy.details.notes}</dt>
          <dd className="text-xs text-[#172421]">{booking.notes || copy.details.noNotes}</dd>
        </div>

        <div className="pt-2 flex flex-wrap gap-2">
          <a
            href={`tel:+91${phoneDigits}`}
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#172421] inline-flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{copy.nextAppointment.call}</span>
          </a>
          <a
            href={buildOwnerDecisionWhatsAppUrl('confirmed', booking, lang)}
            target="_blank"
            rel="noreferrer"
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{copy.actionCentre.whatsapp}</span>
          </a>
        </div>
      </dl>
    </AdminDialog>
  );
};
