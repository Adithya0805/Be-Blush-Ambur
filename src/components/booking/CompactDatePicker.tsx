import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatLocalDate, getTodayDateString, getUpcomingDates } from '../../lib/bookingService';
import type { PortalLanguage } from '../../onboarding/types';
import { LUXURY_EASE } from '../EditorialMotion';

interface CompactDatePickerProps {
  lang: PortalLanguage;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
}

const WEEKDAYS_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

function parseDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export const CompactDatePicker: React.FC<CompactDatePickerProps> = ({
  lang,
  selectedDate,
  onSelectDate,
}) => {
  const todayStr = getTodayDateString();
  const next7Days = useMemo(() => getUpcomingDates(7), []);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const initialMonthDate = useMemo(
    () => parseDateKey(selectedDate || todayStr),
    [selectedDate, todayStr]
  );
  const [viewYear, setViewYear] = useState<number>(initialMonthDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialMonthDate.getMonth());

  const isCustomLaterDate = !next7Days.some((d) => d.dateStr === selectedDate);

  const monthMeta = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const label = firstDay.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      month: 'long',
      year: 'numeric',
    });

    const cells: Array<{ dateStr: string; dayNum: number; disabled: boolean } | null> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 120);
    const maxDateStr = formatLocalDate(maxDate);

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      const key = formatLocalDate(d);
      cells.push({
        dateStr: key,
        dayNum: day,
        disabled: key < todayStr || key > maxDateStr,
      });
    }
    return { label, cells };
  }, [viewYear, viewMonth, todayStr, lang]);

  const handlePrevMonth = () => {
    const todayDate = parseDateKey(todayStr);
    if (viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth()) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const weekdays = lang === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;

  return (
    <div className="space-y-3">
      {/* 7-Day Sharp Horizontal Date Strip + Compact Calendar Icon for Future Bridal Dates */}
      <div className="flex items-stretch gap-2">
        <div
          role="radiogroup"
          aria-label={lang === 'ta' ? 'தேதியைத் தேர்ந்தெடுக்கவும்' : 'Select appointment date'}
          className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1 flex-1"
        >
          {next7Days.map((day) => {
            const isSelected = selectedDate === day.dateStr;
            const dateObj = parseDateKey(day.dateStr);
            const weekdayShort = dateObj.toLocaleDateString('en-IN', { weekday: 'short' });
            const dayNum = dateObj.getDate();
            const monthShort = dateObj.toLocaleDateString('en-IN', { month: 'short' });

            return (
              <button
                key={day.dateStr}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  onSelectDate(day.dateStr);
                  setCalendarOpen(false);
                }}
                className={`min-w-[68px] sm:min-w-[76px] py-2.5 px-2 rounded-sm border text-center transition-colors cursor-pointer shrink-0 flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-[#0f2b22] text-[#faf7f2] border-[#c59a38]'
                    : 'bg-[#faf7f2] text-[#1e1a17] border-[#e2d7c5] hover:border-[#c59a38]'
                }`}
              >
                <span
                  className={`text-[10px] uppercase tracking-[0.12em] font-medium ${
                    isSelected ? 'text-[#c59a38]' : 'text-[#635a52]'
                  }`}
                >
                  {day.isToday ? (lang === 'ta' ? 'இன்று' : 'Today') : weekdayShort}
                </span>
                <span className="text-base font-semibold tabular-nums leading-tight mt-0.5">
                  {dayNum}
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    isSelected ? 'text-[#faf7f2]/80' : 'text-[#635a52]'
                  }`}
                >
                  {monthShort}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Sharp Calendar Icon Button */}
        <button
          type="button"
          onClick={() => {
            const d = parseDateKey(selectedDate || todayStr);
            setViewYear(d.getFullYear());
            setViewMonth(d.getMonth());
            setCalendarOpen((prev) => !prev);
          }}
          aria-expanded={calendarOpen}
          aria-label={lang === 'ta' ? 'பிற தேதியைத் தேர்ந்தெடுக்கவும்' : 'Pick a future date'}
          title={lang === 'ta' ? 'பிற தேதி' : 'Pick a future date'}
          className={`min-w-[54px] px-3 rounded-sm border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 mb-1 ${
            calendarOpen || isCustomLaterDate
              ? 'bg-[#f2ebe1] border-[#c59a38] text-[#0f2b22]'
              : 'bg-[#faf7f2] border-[#e2d7c5] hover:border-[#c59a38] text-[#0f2b22]'
          }`}
        >
          <Calendar className="w-4 h-4 shrink-0 text-[#9e7828]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap">
            {isCustomLaterDate
              ? parseDateKey(selectedDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                })
              : lang === 'ta'
                ? 'மேலும்'
                : 'Dates'}
          </span>
        </button>
      </div>

      {/* Inline Architectural Calendar Popover */}
      <AnimatePresence initial={false}>
        {calendarOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: LUXURY_EASE }}
            className="rounded-sm border border-[#e2d7c5] bg-[#faf7f2] p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="w-8 h-8 rounded-sm hover:bg-[#f2ebe1] flex items-center justify-center text-[#0f2b22] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1e1a17] px-2">
                  {monthMeta.label}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="w-8 h-8 rounded-sm hover:bg-[#f2ebe1] flex items-center justify-center text-[#0f2b22] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setCalendarOpen(false)}
                aria-label="Close calendar"
                className="w-8 h-8 rounded-sm hover:bg-[#f2ebe1] flex items-center justify-center text-[#635a52] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
              {weekdays.map((wd) => (
                <span key={wd} className="text-[11px] font-medium text-[#635a52] py-1">
                  {wd}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {monthMeta.cells.map((cell, idx) => {
                if (!cell) return <span key={`empty-${idx}`} />;
                const isSelected = cell.dateStr === selectedDate;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={cell.disabled}
                    onClick={() => {
                      onSelectDate(cell.dateStr);
                      setCalendarOpen(false);
                    }}
                    className={`h-9 rounded-sm text-xs font-semibold tabular-nums transition-colors ${
                      cell.disabled
                        ? 'text-[#c9c0b3] cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#0f2b22] text-[#faf7f2] border border-[#c59a38] cursor-pointer'
                          : 'text-[#1e1a17] hover:bg-[#f2ebe1] hover:text-[#0f2b22] cursor-pointer'
                    }`}
                  >
                    {cell.dayNum}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
