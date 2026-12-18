import React from 'react';
import { Calendar, Clock, Pencil, ShieldCheck } from 'lucide-react';
import {
  formatDurationCompact,
  formatPrettyDate,
  formatSlotRange,
} from '../../lib/bookingService';
import {
  CatalogServiceRecord,
  formatServicePriceLocalized,
  getLocalizedServiceName,
} from '../../lib/servicesCatalog';
import type { PortalLanguage } from '../../onboarding/types';

interface BookingSummaryProps {
  lang: PortalLanguage;
  selectedServices: CatalogServiceRecord[];
  selectedDate: string;
  selectedHour: number | null;
  requiredSlots: number;
  totalMinutes: number;
  totalPriceLabel: string;
  onEditServices?: () => void;
  onEditTime?: () => void;
}

export const BookingSummary: React.FC<BookingSummaryProps> = ({
  lang,
  selectedServices,
  selectedDate,
  selectedHour,
  requiredSlots,
  totalMinutes,
  totalPriceLabel,
  onEditServices,
  onEditTime,
}) => {
  const isTa = lang === 'ta';

  return (
    <div className="rounded-sm border border-[#E5DED1] bg-white p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5DED1] pb-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0B3D2E]">
          {isTa ? 'முன்பதிவு சுருக்கம்' : 'Appointment Summary'}
        </h3>
        <span className="text-xs font-medium text-[#65736C] tabular-nums">
          {formatDurationCompact(totalMinutes)}
        </span>
      </div>

      {/* Selected Services */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#65736C]">
            {isTa ? 'சேவைகள்' : 'Services'}
          </span>
          {onEditServices && (
            <button
              type="button"
              onClick={onEditServices}
              className="min-h-[36px] px-2 text-xs font-semibold text-[#0B3D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>{isTa ? 'மாற்று' : 'Edit'}</span>
            </button>
          )}
        </div>
        <ul className="space-y-1.5">
          {selectedServices.map((svc) => (
            <li
              key={svc.id}
              className="flex items-baseline justify-between gap-3 text-sm text-[#19241F]"
            >
              <span className="min-w-0 break-words font-medium">
                {getLocalizedServiceName(svc, lang)}
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-[#65736C]">
                {formatServicePriceLocalized(svc.price, Boolean(svc.isOnwards), lang)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Date & Time */}
      <div className="border-t border-[#E5DED1] pt-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#65736C]">
            {isTa ? 'தேதி & நேரம்' : 'Date & Time'}
          </span>
          {onEditTime && (
            <button
              type="button"
              onClick={onEditTime}
              className="min-h-[36px] px-2 text-xs font-semibold text-[#0B3D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>{isTa ? 'மாற்று' : 'Edit'}</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#19241F]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Calendar className="w-4 h-4 text-[#C9A96E] shrink-0" />
            <span>{formatPrettyDate(selectedDate, lang)}</span>
          </span>
          {selectedHour !== null && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B3D2E]">
              <Clock className="w-4 h-4 text-[#C9A96E] shrink-0" />
              <span>{formatSlotRange(selectedHour, requiredSlots)}</span>
            </span>
          )}
        </div>
      </div>

      {/* Total & Pay at Studio */}
      <div className="border-t border-[#E5DED1] pt-3 flex items-center justify-between gap-3">
        <div>
          <span className="text-xs text-[#65736C] block">
            {isTa ? 'மதிப்பிடப்பட்ட தொகை' : 'Estimated Total'}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0B3D2E] mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C9A96E]" />
            <span>
              {isTa ? 'ஸ்டுடியோவில் செலுத்தவும் (₹0 முன்பணம்)' : 'Pay at Studio (₹0 Advance)'}
            </span>
          </span>
        </div>
        <span className="text-lg font-bold text-[#062619] tabular-nums">{totalPriceLabel}</span>
      </div>
    </div>
  );
};
