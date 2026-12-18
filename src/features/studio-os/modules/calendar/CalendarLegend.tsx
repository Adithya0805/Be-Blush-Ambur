import React from 'react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { getCalendarCopy } from './calendarI18n';
import type { CalendarSlotVisualState } from './calendarRules';

interface CalendarLegendProps {
  lang: PortalLanguage;
}

const LEGEND_ITEMS: Array<{ state: CalendarSlotVisualState; swatch: string }> = [
  { state: 'available', swatch: 'bg-[#ECFDF3] border-[#BBF7D0]' },
  { state: 'held', swatch: 'bg-[#FEF3C7] border-[#FDE68A]' },
  { state: 'confirmed', swatch: 'bg-[#0B3D2E] border-[#0B3D2E]' },
  { state: 'completed', swatch: 'bg-[#DCFCE7] border-[#86EFAC]' },
  { state: 'blocked', swatch: 'bg-[#FEF2F2] border-[#FECACA]' },
  { state: 'holiday', swatch: 'bg-[#FAF5EB] border-[#E7D8BA]' },
  { state: 'past', swatch: 'bg-[#F6F7F5] border-[#E2E8E5]' },
];

export const CalendarLegend: React.FC<CalendarLegendProps> = ({ lang }) => {
  const copy = getCalendarCopy(lang);
  return (
    <div
      className="flex flex-wrap items-center gap-3 px-1 text-[11px] font-medium text-[#64748B]"
      aria-label={copy.legendTitle}
    >
      <span className="font-semibold text-[#172421]">{copy.legendTitle}:</span>
      {LEGEND_ITEMS.map(({ state, swatch }) => (
        <span key={state} className="inline-flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded border ${swatch}`} aria-hidden="true" />
          <span>{copy.states[state]}</span>
        </span>
      ))}
    </div>
  );
};
