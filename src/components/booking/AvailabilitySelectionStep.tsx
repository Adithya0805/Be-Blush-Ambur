import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellPlus,
  Calendar,
  CalendarDays,
  ChevronDown,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { AvailableTimeSlot } from '../../hooks/useBookingAvailability';
import { ChairId, formatDurationCompact, formatPrettyDate } from '../../lib/bookingService';
import type { StudioSettingsRecord } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { BookingErrorState } from './BookingErrorState';

interface AvailabilitySelectionStepProps {
  lang: PortalLanguage;
  todayStr: string;
  tomorrowStr: string;
  selectedDate: string;
  selectedHour: number | null;
  totalMinutes: number;
  loading: boolean;
  streamError: string;
  holidayInfo: { closedForAll: boolean; label: string };
  availableSlots: AvailableTimeSlot[];
  earliestSlot: AvailableTimeSlot | null;
  slotConflictNotice: string;
  studioSettings: StudioSettingsRecord;
  onSelectDate: (dateStr: string) => void;
  onSelectTime: (hour: number, chairId: ChairId) => void;
  onRetryAvailability: () => void;
  onOpenWaitlist: () => void;
  onBack: () => void;
  onContinue: () => void;
}

export const AvailabilitySelectionStep: React.FC<AvailabilitySelectionStepProps> = ({
  lang,
  todayStr,
  tomorrowStr,
  selectedDate,
  selectedHour,
  totalMinutes,
  loading,
  streamError,
  holidayInfo,
  availableSlots,
  earliestSlot,
  slotConflictNotice,
  studioSettings,
  onSelectDate,
  onSelectTime,
  onRetryAvailability,
  onOpenWaitlist,
  onBack,
  onContinue,
}) => {
  const isTa = lang === 'ta';
  const [showCustomDate, setShowCustomDate] = useState<boolean>(
    selectedDate !== todayStr && selectedDate !== tomorrowStr
  );
  const [showAllTimes, setShowAllTimes] = useState<boolean>(false);

  const maxDateStr = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 120);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
  }, []);

  const isCustomDate = selectedDate !== todayStr && selectedDate !== tomorrowStr;
  const visibleSlots = showAllTimes ? availableSlots : availableSlots.slice(0, 6);
  const hasMoreSlots = availableSlots.length > 6;

  return (
    <section aria-labelledby="express-step2-heading" className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1
            id="express-step2-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold text-[#062619] leading-tight"
          >
            {isTa ? 'நீங்கள் எப்போது வர விரும்புகிறீர்கள்?' : 'When would you like to visit?'}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">
            {isTa
              ? `தேவைப்படும் நேரம்: ${formatDurationCompact(totalMinutes)} (இந்திய நேரம்)`
              : `Appointment duration: ${formatDurationCompact(totalMinutes)} · All times IST`}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 rounded-sm border border-[#E5DED1] bg-white text-xs font-semibold text-[#19241F] hover:border-[#0B3D2E] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isTa ? 'சேவைகள்' : 'Services'}</span>
        </button>
      </div>

      {/* 3 Primary Date Options: Today, Tomorrow, Choose Date */}
      <div className="space-y-2.5">
        <div
          role="radiogroup"
          aria-label={isTa ? 'தேதியைத் தேர்ந்தெடுக்கவும்' : 'Choose date'}
          className="grid grid-cols-3 gap-2"
        >
          <button
            type="button"
            role="radio"
            aria-checked={selectedDate === todayStr}
            onClick={() => {
              setShowCustomDate(false);
              onSelectDate(todayStr);
            }}
            className={`min-h-[48px] px-3 py-2 rounded-sm border text-center transition-colors cursor-pointer ${
              selectedDate === todayStr
                ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
            }`}
          >
            <span className="text-xs sm:text-sm font-semibold block">
              {isTa ? 'இன்று' : 'Today'}
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={selectedDate === tomorrowStr}
            onClick={() => {
              setShowCustomDate(false);
              onSelectDate(tomorrowStr);
            }}
            className={`min-h-[48px] px-3 py-2 rounded-sm border text-center transition-colors cursor-pointer ${
              selectedDate === tomorrowStr
                ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
            }`}
          >
            <span className="text-xs sm:text-sm font-semibold block">
              {isTa ? 'நாளை' : 'Tomorrow'}
            </span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={isCustomDate || showCustomDate}
            onClick={() => setShowCustomDate((v) => !v)}
            className={`min-h-[48px] px-3 py-2 rounded-sm border text-center transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              isCustomDate || showCustomDate
                ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
            }`}
          >
            <CalendarDays className="w-4 h-4 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold truncate">
              {isCustomDate
                ? formatPrettyDate(selectedDate, lang)
                : isTa
                ? 'தேதி தேர்வு'
                : 'Choose Date'}
            </span>
          </button>
        </div>

        {(showCustomDate || isCustomDate) && (
          <div className="rounded-sm border border-[#E5DED1] bg-white p-3 flex items-center justify-between gap-3">
            <label
              htmlFor="express-custom-date"
              className="text-xs font-semibold text-[#65736C] shrink-0"
            >
              {isTa ? 'தேதி' : 'Pick a date'}
            </label>
            <input
              id="express-custom-date"
              type="date"
              min={todayStr}
              max={maxDateStr}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) onSelectDate(e.target.value);
              }}
              className="min-h-[44px] px-3 py-1.5 rounded-sm border border-[#E5DED1] text-sm text-[#19241F] bg-[#FAF7F0]"
            />
          </div>
        )}
      </div>

      {/* Conflict notice if previously selected slot became unavailable */}
      {slotConflictNotice && (
        <div
          role="status"
          className="rounded-sm border border-[#C9A96E] bg-[#FFF9EB] px-3.5 py-2.5 text-xs text-[#6B4E16]"
        >
          {slotConflictNotice}
        </div>
      )}

      {/* Availability Area */}
      {streamError ? (
        <BookingErrorState
          lang={lang}
          message={
            isTa
              ? 'நேரடி நேர அட்டவணையைப் பெற முடியவில்லை.'
              : 'Could not load live appointment times.'
          }
          studioSettings={studioSettings}
          onRetry={onRetryAvailability}
          retryLabel={isTa ? 'மீண்டும் முயற்சிக்கவும்' : 'Retry Availability'}
        />
      ) : loading ? (
        <div className="rounded-sm border border-[#E5DED1] bg-white p-6 text-center space-y-2">
          <div className="w-6 h-6 rounded-full border-2 border-[#C9A96E] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-[#65736C]">
            {isTa ? 'கிடைக்கும் நேரங்களைச் சரிபார்க்கிறது...' : 'Checking open times...'}
          </p>
        </div>
      ) : holidayInfo.closedForAll ? (
        <div className="rounded-sm border border-[#E5DED1] bg-white p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <Calendar className="w-5 h-5 text-[#C9A96E] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#19241F]">
                {isTa
                  ? `${formatPrettyDate(selectedDate, lang)} அன்று ஸ்டுடியோ விடுமுறை (${holidayInfo.label}).`
                  : `Studio is closed on ${formatPrettyDate(selectedDate, lang)} (${holidayInfo.label}).`}
              </p>
              <p className="text-xs text-[#65736C] mt-1">
                {isTa
                  ? 'தயவுசெய்து நாளை அல்லது வேறு தேதியைத் தேர்ந்தெடுக்கவும்.'
                  : 'Please choose tomorrow or another date to view open times.'}
              </p>
            </div>
          </div>
          {selectedDate === todayStr && (
            <button
              type="button"
              onClick={() => onSelectDate(tomorrowStr)}
              className="min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] text-white text-xs font-semibold cursor-pointer"
            >
              {isTa ? 'நாளைய நேரங்களைப் பார்க்கவும்' : 'Check Tomorrow'}
            </button>
          )}
        </div>
      ) : availableSlots.length === 0 ? (
        <div className="rounded-sm border border-[#E5DED1] bg-white p-5 space-y-3">
          <p className="text-sm font-semibold text-[#19241F]">
            {isTa
              ? `${formatPrettyDate(selectedDate, lang)} அன்று போதுமான நேரங்கள் இல்லை.`
              : `No open times fit on ${formatPrettyDate(selectedDate, lang)}.`}
          </p>
          <p className="text-xs text-[#65736C]">
            {isTa
              ? 'அடுத்த நாளைத் தேர்ந்தெடுக்கவும் அல்லது காத்திருப்புப் பட்டியலில் சேரவும்.'
              : 'Try the next available day or join the priority waitlist.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedDate === todayStr && (
              <button
                type="button"
                onClick={() => onSelectDate(tomorrowStr)}
                className="min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] text-white text-xs font-semibold cursor-pointer"
              >
                {isTa ? 'நாளை பார்க்கவும்' : 'Try Tomorrow'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenWaitlist}
              className="min-h-[44px] px-4 py-2 rounded-sm border border-[#C9A96E] bg-[#FAF7F0] text-[#062619] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BellPlus className="w-4 h-4 text-[#C9A96E]" />
              <span>{isTa ? 'காத்திருப்புப் பட்டியலில் சேரவும்' : 'Join Waitlist'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Earliest Available Highlight */}
          {earliestSlot && (
            <button
              type="button"
              onClick={() => onSelectTime(earliestSlot.hour, earliestSlot.chairId)}
              aria-pressed={selectedHour === earliestSlot.hour}
              className={`w-full min-h-[54px] p-3.5 rounded-sm border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                selectedHour === earliestSlot.hour
                  ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                  : 'bg-[#FFFDF8] border-[#C9A96E] text-[#19241F] hover:bg-[#FAF7F0]'
              }`}
            >
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.1em] ${
                    selectedHour === earliestSlot.hour ? 'text-[#C9A96E]' : 'text-[#0B3D2E]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isTa ? 'முதல் கிடைக்கும் நேரம்' : 'Earliest Available'}</span>
                </span>
                <p className="text-base font-bold mt-0.5 tabular-nums">{earliestSlot.rangeLabel}</p>
              </div>
              <span
                className={`px-3 py-1.5 rounded-sm text-xs font-bold shrink-0 ${
                  selectedHour === earliestSlot.hour
                    ? 'bg-[#C9A96E] text-[#062619]'
                    : 'bg-[#062619] text-white'
                }`}
              >
                {selectedHour === earliestSlot.hour
                  ? isTa
                    ? 'தேர்ந்தெடுக்கப்பட்டது'
                    : 'Selected'
                  : isTa
                  ? 'தேர்வு செய்'
                  : 'Select'}
              </span>
            </button>
          )}

          {/* Compact Grid of Valid Start Times */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#65736C]">
                {isTa
                  ? `கிடைக்கும் நேரங்கள் (${availableSlots.length})`
                  : `Available Start Times (${availableSlots.length})`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {visibleSlots.map((slot) => {
                const isSelected = selectedHour === slot.hour;
                return (
                  <button
                    key={slot.hour}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectTime(slot.hour, slot.chairId)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-sm border text-center transition-colors flex flex-col items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                        : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
                    }`}
                  >
                    <span className="text-sm font-bold tabular-nums inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#C9A96E] shrink-0" />
                      <span>{slot.label}</span>
                    </span>
                    <span
                      className={`text-[11px] tabular-nums mt-0.5 ${
                        isSelected ? 'text-[#E5DED1]' : 'text-[#65736C]'
                      }`}
                    >
                      {slot.rangeLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasMoreSlots && (
              <button
                type="button"
                onClick={() => setShowAllTimes((v) => !v)}
                className="w-full min-h-[44px] px-3 py-2 rounded-sm border border-[#E5DED1] bg-white text-xs font-semibold text-[#0B3D2E] hover:border-[#C9A96E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>
                  {showAllTimes
                    ? isTa
                      ? 'குறைவான நேரங்களைக் காட்டு'
                      : 'Show fewer times'
                    : isTa
                    ? `மேலும் ${availableSlots.length - 6} நேரங்களைக் காட்டு`
                    : `Show all ${availableSlots.length} times`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showAllTimes ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sticky Bottom Continue CTA */}
      <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-sm border-t sm:border border-[#E5DED1] sm:rounded-sm flex items-center justify-between gap-3">
        <div className="min-w-0">
          {selectedHour !== null ? (
            <>
              <p className="text-xs text-[#65736C] truncate">
                {formatPrettyDate(selectedDate, lang)}
              </p>
              <p className="text-sm font-bold text-[#062619] tabular-nums">
                {availableSlots.find((s) => s.hour === selectedHour)?.rangeLabel || ''}
              </p>
            </>
          ) : (
            <p className="text-xs sm:text-sm text-[#65736C]">
              {isTa ? 'தொடர ஒரு நேரத்தைத் தேர்ந்தெடுக்கவும்' : 'Pick a time to continue'}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={selectedHour === null || loading || Boolean(streamError)}
          onClick={onContinue}
          className="min-h-[46px] px-5 py-2.5 rounded-sm bg-[#C9A96E] hover:bg-[#B89557] disabled:opacity-45 disabled:cursor-not-allowed text-[#062619] text-xs sm:text-sm font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
        >
          <span>{isTa ? 'தொடரவும்' : 'Continue'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </section>
  );
};
