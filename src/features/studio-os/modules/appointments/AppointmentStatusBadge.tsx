import React from 'react';
import { Clock } from 'lucide-react';
import type { BookingRecord } from '../../../../lib/bookingService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminStatusBadge } from '../../components/ui';
import { EXPIRING_HOLD_THRESHOLD_MS } from '../overview/overviewMetrics';
import { getHoldMinutesRemaining } from './appointmentRules';
import { getAppointmentsCopy } from './appointmentsI18n';

interface AppointmentStatusBadgeProps {
  lang: PortalLanguage;
  booking: BookingRecord;
  nowMs: number;
}

export const AppointmentStatusBadge: React.FC<AppointmentStatusBadgeProps> = ({
  lang,
  booking,
  nowMs,
}) => {
  const copy = getAppointmentsCopy(lang);
  const label = copy.statuses[booking.status as keyof typeof copy.statuses] ?? booking.status;

  if (booking.status === 'held') {
    const minsLeft = getHoldMinutesRemaining(booking, nowMs);
    if (minsLeft !== null && minsLeft <= 0) {
      return <AdminStatusBadge tone="neutral" label={copy.actions.expiredHold} />;
    }
    const isUrgent =
      minsLeft !== null && minsLeft * 60_000 <= EXPIRING_HOLD_THRESHOLD_MS;
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <AdminStatusBadge
          tone={isUrgent ? 'error' : 'warning'}
          label={label}
          icon={<Clock className="w-3 h-3" />}
        />
        {minsLeft !== null && (
          <span
            className={`text-[11px] font-semibold tabular-nums ${
              isUrgent ? 'text-[#DC2626]' : 'text-[#D97706]'
            }`}
          >
            {copy.actions.expiresIn(minsLeft)}
          </span>
        )}
      </div>
    );
  }

  const tone =
    booking.status === 'confirmed'
      ? 'info'
      : booking.status === 'completed'
      ? 'success'
      : booking.status === 'cancelled' || booking.status === 'rejected'
      ? 'error'
      : 'neutral';

  return <AdminStatusBadge tone={tone} label={label} />;
};
