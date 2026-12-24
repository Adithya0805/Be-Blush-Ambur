import React from 'react';
import type { BookingRecord } from '../../../../lib/bookingService';
import {
  buildMonthCalendarGrid,
  formatMonthTitle,
  getWeekdayLabels,
} from '../../../../lib/calendarHelpers';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import { getCalendarCopy } from './calendarI18n';
import { CalendarResourceFilter, summarizeCalendarDay } from './calendarRules';

interface CalendarMonthViewProps {
  lang: PortalLanguage;
  selectedDate: string;
  todayStr: string;
  nowMs: number;
  resourceFilter: CalendarResourceFilter;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  onOpenDayView: (dateStr: string) => void;
}

export const CalendarMonthView: React.FC<CalendarMonthViewProps> = ({
  lang,
  selectedDate,
  todayStr,
  nowMs,
  resourceFilter,
  settings,
  bookings,
  onOpenDayView,
}) => {
  const copy = getCalendarCopy(lang);
  const [yStr, mStr] = selectedDate.split('-');
  const year = Number.parseInt(yStr || '2026', 10);
  const monthIndex0 = Math.max(0, Math.min(11, (Number.parseInt(mStr || '1', 10) || 1) - 1));

  const weekdays = getWeekdayLabels(lang);
  const grid = buildMonthCalendarGrid(year, monthIndex0);
  const filteredBookings =
    resourceFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.chairId === resourceFilter);

  return (
    <AdminCard className="p-0 overflow-hidden">
      <div className="px-4 py-3 bg-[#F6F7F5] border-b border-[#E2E8E5]">
        <h3 className="text-sm font-semibold text-[#172421]">
          {formatMonthTitle(year, monthIndex0, lang)}
        </h3>
      </div>

      <div className="grid grid-cols-7 border-b border-[#E2E8E5] bg-[#FAFBF9]">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="py-2 text-center text-[11px] font-semibold text-[#64748B] uppercase tracking-wider"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-[#E2E8E5]">
        {grid.map((cell) => {
          const stats = summarizeCalendarDay({
            dateStr: cell.dateStr,
            bookings: filteredBookings,
            settings,
            nowMs,
          });
          const isToday = cell.dateStr === todayStr;
          const isSelected = cell.dateStr === selectedDate;

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() => onOpenDayView(cell.dateStr)}
              className={`min-h-[76px] sm:min-h-[92px] p-1.5 sm:p-2 text-left flex flex-col justify-between gap-1 cursor-pointer transition-colors ${
                !cell.inCurrentMonth ? 'bg-[#F6F7F5]/60 text-[#94A3B8]' : 'bg-white text-[#172421]'
              } ${isSelected ? 'ring-2 ring-inset ring-[#0B3D2E]' : 'hover:bg-[#F6F7F5]'}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isToday
                      ? 'px-1.5 py-0.5 rounded bg-[#C9A96E] text-[#062619]'
                      : ''
                  }`}
                >
                  {cell.dayNum}
                </span>
                {stats.bridalCount > 0 && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#C9A96E]"
                    title={copy.summary.bridal}
                  />
                )}
              </div>

              {stats.isHoliday ? (
                <span className="text-[10px] font-semibold text-[#9A7738] truncate">
                  {copy.holidayClosed}
                </span>
              ) : stats.totalCount > 0 ? (
                <div className="space-y-0.5">
                  <span className="block text-[10px] sm:text-[11px] font-semibold text-[#0B3D2E] tabular-nums">
                    {stats.totalCount} {copy.summary.appointments}
                  </span>
                  {stats.pendingCount > 0 && (
                    <span className="block text-[10px] font-semibold text-[#D97706] tabular-nums">
                      {stats.pendingCount} {copy.summary.pending}
                    </span>
                  )}
                </div>
              ) : null}
            </button>
          );
        })}
      </div>
    </AdminCard>
  );
};
