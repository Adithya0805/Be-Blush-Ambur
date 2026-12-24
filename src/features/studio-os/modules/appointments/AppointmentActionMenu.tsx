import React from 'react';
import { CalendarClock, Check, CheckCircle2, Eye, RotateCcw, X } from 'lucide-react';
import { isLiveAdminRescheduleEnabled, type BookingRecord } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton } from '../../components/ui';
import { isBookingHoldActive } from '../overview/overviewMetrics';
import { canCompleteBooking, canRescheduleBooking } from './appointmentRules';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentActionMenuProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  todayStr: string;
  nowMs: number;
  busyBookingId: string | null;
  compact?: boolean;
  onConfirm: (booking: BookingRecord) => void;
  onReject: (booking: BookingRecord) => void;
  onComplete: (booking: BookingRecord) => void;
  onCancel: (booking: BookingRecord) => void;
  onReschedule: (booking: BookingRecord) => void;
  onRebook: (booking: BookingRecord) => void;
  onViewDetails: (booking: BookingRecord) => void;
}

export const AppointmentActionMenu: React.FC<AppointmentActionMenuProps> = ({
  lang,
  booking,
  todayStr,
  nowMs,
  busyBookingId,
  compact = false,
  onConfirm,
  onReject,
  onComplete,
  onCancel,
  onReschedule,
  onRebook,
  onViewDetails,
}) => {
  const copy = getAppointmentsCopy(lang);
  const isBusy = busyBookingId === booking.id;
  const activeHold = isBookingHoldActive(booking, nowMs);
  const completable = canCompleteBooking(booking, todayStr, nowMs);
  const rescheduleEnabled = isLiveAdminRescheduleEnabled();
  const reschedulable = canRescheduleBooking(booking, nowMs);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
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
          {!compact && (
            <>
              <AdminButton
                variant="outline"
                size="sm"
                disabled={!rescheduleEnabled || !reschedulable || isBusy}
                title={!rescheduleEnabled ? copy.actions.rescheduleDisabled : undefined}
                icon={<CalendarClock className="w-3.5 h-3.5" />}
                onClick={() => onReschedule(booking)}
              >
                {copy.actions.reschedule}
              </AdminButton>
              <AdminButton
                variant="danger"
                size="sm"
                disabled={isBusy}
                icon={<X className="w-3.5 h-3.5" />}
                onClick={() => onReject(booking)}
              >
                {copy.actions.reject}
              </AdminButton>
            </>
          )}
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
          {!compact && (
            <>
              <AdminButton
                variant="outline"
                size="sm"
                disabled={!rescheduleEnabled || !reschedulable || isBusy}
                title={!rescheduleEnabled ? copy.actions.rescheduleDisabled : undefined}
                icon={<CalendarClock className="w-3.5 h-3.5" />}
                onClick={() => onReschedule(booking)}
              >
                {copy.actions.reschedule}
              </AdminButton>
              <AdminButton
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => onCancel(booking)}
              >
                {copy.actions.cancel}
              </AdminButton>
            </>
          )}
        </>
      )}

      {(booking.status === 'cancelled' || booking.status === 'rejected') && !compact && (
        <AdminButton
          variant="outline"
          size="sm"
          icon={<RotateCcw className="w-3.5 h-3.5" />}
          onClick={() => onRebook(booking)}
        >
          {copy.actions.rebook}
        </AdminButton>
      )}

      <AdminButton
        variant="ghost"
        size="sm"
        icon={<Eye className="w-3.5 h-3.5" />}
        onClick={() => onViewDetails(booking)}
      >
        {copy.actions.details}
      </AdminButton>
    </div>
  );
};
