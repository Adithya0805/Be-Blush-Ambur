import React from 'react';
import {
  BookingRecord,
  formatPrettyDate,
  formatSlotRange,
  getBookingSlotCount,
  getChairLabel,
} from '../../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../../lib/studioSettingsRules';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminCard, AdminStatusBadge } from '../../components/ui';
import { getCalendarCopy } from './calendarI18n';
import { CalendarResourceFilter, summarizeCalendarDay } from './calendarRules';

interface CalendarWeekViewProps {
  lang: PortalLanguage;
  dates: string[];
  selectedDate: string;
  todayStr: string;
  nowMs: number;
  resourceFilter: CalendarResourceFilter;
  settings: StudioSettingsRecord;
  bookings: BookingRecord[];
  onSelectDate: (date: string) => void;
  onOpenDayView: (date: string) => void;
  onSelectBooking: (booking: BookingRecord) => void;
}

export const CalendarWeekView: React.FC<CalendarWeekViewProps> = ({
  lang,
  dates,
  selectedDate,
  todayStr,
  nowMs,
  resourceFilter,
  settings,
  bookings,
  onSelectDate,
  onOpenDayView,
  onSelectBooking,
}) => {
  const copy = getCalendarCopy(lang);
  const filteredBookings =
    resourceFilter === 'all'
      ? bookings
      : bookings.filter((b) => b.chairId === resourceFilter);

  const selectedDayBookings = filteredBookings
    .filter(
      (b) =>
        b.date === selectedDate &&
        b.status !== 'cancelled' &&
        b.status !== 'rejected'
    )
    .sort((a, b) => a.hour - b.hour);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {dates.map((dateStr) => {
          const stats = summarizeCalendarDay({
            dateStr,
            bookings: filteredBookings,
            settings,
            nowMs,
          });
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === todayStr;
          const dt = new Date(`${dateStr}T12:00:00+05:30`);
          const weekday = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', {
            timeZone: 'Asia/Kolkata',
            weekday: 'short',
          }).format(dt);
          const dayNum = dateStr.slice(8, 10);

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate(dateStr)}
              aria-pressed={isSelected}
              className={`p-3 rounded-xl border text-left space-y-2 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                  : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-medium ${isSelected ? 'text-white/80' : 'text-[#64748B]'}`}>
                  {weekday}
                </span>
                {isToday && (
                  <span className="px-1.5 py-0.5 rounded bg-[#C9A96E] text-[#062619] text-[10px] font-bold">
                    {copy.today}
                  </span>
                )}
              </div>
              <p className="text-lg font-semibold tabular-nums">{dayNum}</p>
              {stats.isHoliday ? (
                <p className="text-[11px] font-semibold text-[#C9A96E] truncate">
                  {copy.holidayClosed}
                </p>
              ) : (
                <div className="text-[11px] space-y-0.5">
                  <p className={isSelected ? 'text-white/90' : 'text-[#64748B]'}>
                    {stats.totalCount} {copy.summary.appointments}
                  </p>
                  {stats.pendingCount > 0 && (
                    <p className={isSelected ? 'text-[#FDE68A]' : 'text-[#D97706]'}>
                      {stats.pendingCount} {copy.summary.pending}
                    </p>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Schedule Panel */}
      <AdminCard className="p-0 overflow-hidden">
        <div className="px-4 py-3 bg-[#F6F7F5] border-b border-[#E2E8E5] flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#172421]">
            {formatPrettyDate(selectedDate, lang)}
          </h3>
          <AdminButton variant="outline" size="sm" onClick={() => onOpenDayView(selectedDate)}>
            {copy.views.day}
          </AdminButton>
        </div>
        {selectedDayBookings.length === 0 ? (
          <p className="p-4 text-xs text-[#64748B]">{copy.emptyAgendaTitle}</p>
        ) : (
          <div className="divide-y divide-[#E2E8E5]">
            {selectedDayBookings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBooking(b)}
                className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F6F7F5] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#172421] truncate">{b.customerName}</p>
                  <p className="text-xs text-[#64748B] truncate">
                    {formatSlotRange(b.hour, getBookingSlotCount(b))} · {b.serviceName} ·{' '}
                    {getChairLabel(b.chairId, lang)}
                  </p>
                </div>
                <AdminStatusBadge
                  tone={b.status === 'held' ? 'warning' : b.status === 'completed' ? 'success' : 'info'}
                  label={b.status}
                />
              </button>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
};
