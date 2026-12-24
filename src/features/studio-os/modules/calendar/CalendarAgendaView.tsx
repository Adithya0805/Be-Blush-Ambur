import React from 'react';
import { Lock, Plus } from 'lucide-react';
import {
  BookingRecord,
  ChairId,
  DualChairDateLocksMap,
  formatHourLabel,
  formatSlotRange,
  getBookingSlotCount,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard, AdminEmptyState, AdminStatusBadge } from '../../components/ui';
import { getCalendarCopy } from './calendarI18n';
import { buildChairTimeline, CalendarResourceFilter } from './calendarRules';

interface CalendarAgendaViewProps {
  lang: PortalLanguage;
  selectedDate: string;
  todayStr: string;
  nowMs: number;
  resourceFilter: CalendarResourceFilter;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  locksForDate: DualChairDateLocksMap | undefined;
  dataReady: boolean;
  onSelectBooking: (booking: BookingRecord) => void;
  onQuickBook: (date: string, chairId: ChairId, hour: number) => void;
  onToggleBlock: (date: string, chairId: ChairId, hour: number, currentlyBlocked: boolean) => void;
}

export const CalendarAgendaView: React.FC<CalendarAgendaViewProps> = ({
  lang,
  selectedDate,
  todayStr,
  nowMs,
  resourceFilter,
  settings,
  bookings,
  locksForDate,
  dataReady,
  onSelectBooking,
  onQuickBook,
  onToggleBlock,
}) => {
  const copy = getCalendarCopy(lang);
  const chairs: ChairId[] =
    resourceFilter === 'all' ? ['salon', 'bridal'] : [resourceFilter];

  const dayBookings = bookings
    .filter(
      (b) =>
        b.date === selectedDate &&
        (resourceFilter === 'all' || b.chairId === resourceFilter) &&
        b.status !== 'cancelled' &&
        b.status !== 'rejected'
    )
    .sort((a, b) => a.hour - b.hour);

  return (
    <div className="space-y-4">
      <AdminCard className="p-0 overflow-hidden">
        <div className="px-4 py-3 bg-[#F6F7F5] border-b border-[#E2E8E5] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#172421]">
            {copy.summary.appointments} ({dayBookings.length})
          </h3>
        </div>
        {dayBookings.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={copy.emptyAgendaTitle}
              description={copy.emptyAgendaBody}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8E5]">
            {dayBookings.map((b) => {
              const span = getBookingSlotCount(b);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBooking(b)}
                  className="w-full p-4 text-left space-y-1.5 hover:bg-[#F6F7F5] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0B3D2E] tabular-nums">
                      {formatSlotRange(b.hour, span)} ({copy.durationHours(span)})
                    </span>
                    <AdminStatusBadge
                      tone={
                        b.status === 'held'
                          ? 'warning'
                          : b.status === 'completed'
                          ? 'success'
                          : 'info'
                      }
                      label={b.status}
                    />
                  </div>
                  <p className="text-base font-semibold text-[#172421]">{b.customerName}</p>
                  <p className="text-xs text-[#64748B]">
                    {b.serviceName} ·{' '}
                    {b.chairId === 'salon' ? copy.resources.salon : copy.resources.bridal}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </AdminCard>

      {/* Available & Blocked Slots per Chair */}
      {chairs.map((chairId) => {
        const timeline = buildChairTimeline({
          chairId,
          dateStr: selectedDate,
          todayStr,
          settings,
          bookings,
          locksForDate,
          dataReady,
          nowMs,
        });
        const actionSlots = timeline.filter(
          (s) => s.state === 'available' || s.state === 'blocked'
        );
        const isHoliday = timeline.length > 0 && timeline[0].state === 'holiday';

        return (
          <AdminCard key={chairId} className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#172421]">
                {chairId === 'salon' ? copy.resources.salon : copy.resources.bridal}
              </h4>
              {isHoliday && <AdminStatusBadge tone="gold" label={copy.holidayClosed} />}
            </div>

            {!isHoliday && (
              <div className="flex flex-wrap gap-2">
                {actionSlots.length === 0 ? (
                  <p className="text-xs text-[#64748B]">{copy.states.past}</p>
                ) : (
                  actionSlots.map((slot) =>
                    slot.state === 'available' ? (
                      <button
                        key={slot.hour}
                        type="button"
                        onClick={() => onQuickBook(selectedDate, chairId, slot.hour)}
                        className="min-h-[44px] px-3 py-2 rounded-lg bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{formatHourLabel(slot.hour)}</span>
                      </button>
                    ) : (
                      <button
                        key={slot.hour}
                        type="button"
                        onClick={() => onToggleBlock(selectedDate, chairId, slot.hour, true)}
                        className="min-h-[44px] px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{formatHourLabel(slot.hour)}</span>
                      </button>
                    )
                  )
                )}
              </div>
            )}
          </AdminCard>
        );
      })}
    </div>
  );
};
