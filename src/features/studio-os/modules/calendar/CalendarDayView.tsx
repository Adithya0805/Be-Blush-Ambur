import React from 'react';
import { Clock, Lock, Plus } from 'lucide-react';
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
import { AdminCard, AdminStatusBadge } from '../../components/ui';
import { getIstHour } from '../overview/overviewMetrics';
import { getCalendarCopy } from './calendarI18n';
import {
  buildChairTimeline,
  CalendarResourceFilter,
  TimelineSlotEntry,
} from './calendarRules';

interface CalendarDayViewProps {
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

function getBlockClasses(state: TimelineSlotEntry['state']): string {
  switch (state) {
    case 'confirmed':
      return 'bg-[#0B3D2E] text-white border-[#062619]';
    case 'completed':
      return 'bg-[#ECFDF3] text-[#14532D] border-[#86EFAC]';
    case 'held':
      return 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]';
    default:
      return 'bg-[#F6F7F5] text-[#172421] border-[#E2E8E5]';
  }
}

export const CalendarDayView: React.FC<CalendarDayViewProps> = ({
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
  const currentIstHour = selectedDate === todayStr ? getIstHour(nowMs) : -1;

  return (
    <div
      className={`grid grid-cols-1 ${
        chairs.length === 2 ? 'lg:grid-cols-2' : ''
      } gap-4`}
    >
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
        const chairTitle =
          chairId === 'salon' ? copy.resources.salon : copy.resources.bridal;
        const isHoliday = timeline.length > 0 && timeline[0].state === 'holiday';

        return (
          <AdminCard key={chairId} className="p-0 overflow-hidden">
            <div className="px-4 py-3 bg-[#F6F7F5] border-b border-[#E2E8E5] flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#172421]">{chairTitle}</h3>
              {isHoliday && <AdminStatusBadge tone="gold" label={copy.holidayClosed} />}
            </div>

            <div className="divide-y divide-[#E2E8E5]">
              {timeline.map((slot) => {
                // Skip continuation hours of a multi-hour booking (rendered as one continuous block at startHour)
                if (slot.booking && !slot.isBookingStart) {
                  return null;
                }

                const isCurrentHour = slot.hour === currentIstHour;
                const slotCount = slot.booking ? getBookingSlotCount(slot.booking) : 1;

                if (slot.booking && slot.isBookingStart) {
                  const b = slot.booking;
                  const rangeLabel = formatSlotRange(b.hour, slotCount);
                  return (
                    <div
                      key={slot.hour}
                      className={`p-3 flex items-stretch gap-3 ${
                        isCurrentHour ? 'bg-[#FAF5EB]/50' : ''
                      }`}
                    >
                      <div className="w-20 shrink-0 text-xs font-semibold text-[#64748B] tabular-nums pt-1">
                        <div>{formatHourLabel(b.hour)}</div>
                        {slotCount > 1 && (
                          <div className="text-[10px] text-[#0B3D2E] mt-0.5">
                            {copy.durationHours(slotCount)}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectBooking(b)}
                        style={{ minHeight: `${Math.max(56, slotCount * 48)}px` }}
                        className={`flex-1 rounded-xl border p-3 text-left flex flex-col justify-between gap-1 cursor-pointer transition-opacity hover:opacity-95 ${getBlockClasses(
                          slot.state
                        )}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{b.customerName}</span>
                          <span className="text-[11px] font-medium opacity-90">
                            {copy.states[slot.state]} · {b.referenceCode}
                          </span>
                        </div>
                        <div className="text-xs opacity-90">
                          {b.serviceName} · {rangeLabel} ({copy.durationHours(slotCount)})
                        </div>
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={slot.hour}
                    className={`px-3 py-2.5 flex items-center justify-between gap-3 ${
                      isCurrentHour ? 'bg-[#FAF5EB]/60 border-l-4 border-l-[#C9A96E]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-20 shrink-0 text-xs font-semibold text-[#64748B] tabular-nums flex items-center gap-1">
                        {isCurrentHour && <Clock className="w-3 h-3 text-[#C9A96E]" />}
                        <span>{formatHourLabel(slot.hour)}</span>
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {copy.states[slot.state]}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {slot.state === 'available' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onQuickBook(selectedDate, chairId, slot.hour)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#ECFDF3] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{copy.quickBookCta}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBlock(selectedDate, chairId, slot.hour, false)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E2E8E5] bg-white hover:bg-[#F6F7F5] text-xs font-medium text-[#64748B] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Lock className="w-3 h-3" />
                            <span>{copy.blockCta}</span>
                          </button>
                        </>
                      )}

                      {slot.state === 'blocked' && (
                        <button
                          type="button"
                          onClick={() => onToggleBlock(selectedDate, chairId, slot.hour, true)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-xs font-semibold text-[#DC2626] cursor-pointer"
                        >
                          {copy.unblockCta}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </AdminCard>
        );
      })}
    </div>
  );
};
