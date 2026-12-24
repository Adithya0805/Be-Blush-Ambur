import React from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  MessageCircle,
  Phone,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  BookingRecord,
  buildOwnerDecisionWhatsAppUrl,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
  isLiveAdminRescheduleEnabled,
} from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDrawer } from '../../components/ui';
import { isBookingHoldActive } from '../overview/overviewMetrics';
import { canCompleteBooking, canRescheduleBooking } from './appointmentRules';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentDetailDrawerProps {
  open: boolean;
  lang: PortalLanguage;
  booking: BookingRecord | null;
  todayStr: string;
  nowMs: number;
  busyBookingId: string | null;
  onClose: () => void;
  onConfirm: (b: BookingRecord) => void;
  onReject: (b: BookingRecord) => void;
  onComplete: (b: BookingRecord) => void;
  onCancel: (b: BookingRecord) => void;
  onReschedule: (b: BookingRecord) => void;
  onRebook: (b: BookingRecord) => void;
  onViewInCalendar?: (b: BookingRecord) => void;
}

export const AppointmentDetailDrawer: React.FC<AppointmentDetailDrawerProps> = ({
  open,
  lang,
  booking,
  todayStr,
  nowMs,
  busyBookingId,
  onClose,
  onConfirm,
  onReject,
  onComplete,
  onCancel,
  onReschedule,
  onRebook,
  onViewInCalendar,
}) => {
  const copy = getAppointmentsCopy(lang);

  if (!booking) {
    return (
      <AdminDrawer
        open={open}
        title={copy.drawer.title}
        closeLabel={copy.drawer.close}
        onClose={onClose}
      >
        <p className="text-sm text-[#64748B]">{copy.drawer.unavailableNotice}</p>
      </AdminDrawer>
    );
  }

  const slotRange = formatSlotRange(booking.hour, getBookingSlotCount(booking));
  const isBusy = busyBookingId === booking.id;
  const activeHold = isBookingHoldActive(booking, nowMs);
  const completable = canCompleteBooking(booking, todayStr, nowMs);
  const rescheduleEnabled = isLiveAdminRescheduleEnabled();
  const reschedulable = canRescheduleBooking(booking, nowMs);
  const phoneDigits = booking.customerPhone.replace(/\D/g, '').slice(-10);
  const sourceLabel =
    copy.sources[booking.source as keyof typeof copy.sources] ?? booking.source;
  const createdLabel =
    typeof booking.createdAtMs === 'number' && booking.createdAtMs > 0
      ? new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(booking.createdAtMs))
      : null;

  return (
    <AdminDrawer
      open={open}
      title={copy.drawer.title}
      subtitle={booking.referenceCode}
      closeLabel={copy.drawer.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {activeHold && (
              <>
                <AdminButton
                  variant="primary"
                  size="sm"
                  loading={isBusy}
                  icon={<Check className="w-3.5 h-3.5" />}
                  onClick={() => onConfirm(booking)}
                >
                  {copy.actions.confirm}
                </AdminButton>
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={!rescheduleEnabled || !reschedulable || isBusy}
                  title={!rescheduleEnabled ? copy.actions.rescheduleDisabled : undefined}
                  icon={<CalendarClock className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onReschedule(booking);
                  }}
                >
                  {copy.actions.reschedule}
                </AdminButton>
                <AdminButton
                  variant="danger"
                  size="sm"
                  disabled={isBusy}
                  icon={<X className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onReject(booking);
                  }}
                >
                  {copy.actions.reject}
                </AdminButton>
              </>
            )}

            {booking.status === 'confirmed' && (
              <>
                <AdminButton
                  variant="primary"
                  size="sm"
                  loading={isBusy}
                  disabled={!completable}
                  title={!completable ? copy.actions.futureCompleteBlocked : undefined}
                  icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={() => onComplete(booking)}
                >
                  {copy.actions.complete}
                </AdminButton>
                <AdminButton
                  variant="outline"
                  size="sm"
                  disabled={!rescheduleEnabled || !reschedulable || isBusy}
                  title={!rescheduleEnabled ? copy.actions.rescheduleDisabled : undefined}
                  icon={<CalendarClock className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onReschedule(booking);
                  }}
                >
                  {copy.actions.reschedule}
                </AdminButton>
                <AdminButton
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => {
                    onClose();
                    onCancel(booking);
                  }}
                >
                  {copy.actions.cancel}
                </AdminButton>
              </>
            )}

            {(booking.status === 'cancelled' || booking.status === 'rejected') && (
              <AdminButton
                variant="outline"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  onClose();
                  onRebook(booking);
                }}
              >
                {copy.actions.rebook}
              </AdminButton>
            )}
          </div>

          <AdminButton variant="outline" size="sm" onClick={onClose}>
            {lang === 'ta' ? 'மூடு' : 'Close'}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8E5]">
          <AppointmentStatusBadge lang={lang} booking={booking} nowMs={nowMs} />
          <span className="text-xs font-medium text-[#64748B]">{sourceLabel}</span>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.customer}</dt>
            <dd className="font-semibold text-[#172421]">{booking.customerName}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.phone}</dt>
            <dd className="font-medium text-[#172421] tabular-nums">{booking.customerPhone}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.service}</dt>
            <dd className="font-medium text-[#172421] text-right">{booking.serviceName}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.dateTime}</dt>
            <dd className="font-medium text-[#172421] text-right">
              {formatPrettyDate(booking.date, lang)} · {slotRange}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.resource}</dt>
            <dd className="font-medium text-[#172421]">{getChairLabel(booking.chairId, lang)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#64748B]">{copy.drawer.estimatedPrice}</dt>
            <dd className="font-semibold text-[#0B3D2E]">{booking.priceLabel}</dd>
          </div>
          {createdLabel && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#64748B]">{copy.drawer.createdAt}</dt>
              <dd className="text-xs text-[#64748B]">{createdLabel}</dd>
            </div>
          )}
        </dl>

        <div className="pt-3 border-t border-[#E2E8E5] space-y-1">
          <p className="text-xs font-semibold text-[#64748B]">{copy.drawer.notes}</p>
          <p className="text-xs text-[#172421] leading-relaxed">
            {booking.notes || copy.drawer.noNotes}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap gap-2">
          <a
            href={`tel:+91${phoneDigits}`}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#172421] inline-flex items-center gap-1.5"
          >
            <Phone className="w-4 h-4" />
            <span>{copy.actions.call}</span>
          </a>
          <a
            href={buildOwnerDecisionWhatsAppUrl('confirmed', booking, lang)}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{copy.actions.whatsapp}</span>
          </a>
          {onViewInCalendar && (
            <AdminButton
              variant="outline"
              size="sm"
              icon={<CalendarClock className="w-4 h-4" />}
              onClick={() => {
                onClose();
                onViewInCalendar(booking);
              }}
            >
              {copy.actions.viewInCalendar}
            </AdminButton>
          )}
        </div>
      </div>
    </AdminDrawer>
  );
};
