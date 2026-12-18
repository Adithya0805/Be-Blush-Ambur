import React from 'react';
import { Check } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import type { ExpressBookingStep } from '../../hooks/useBookingFlow';

interface BookingProgressProps {
  step: ExpressBookingStep;
  lang: PortalLanguage;
  canGoStep2: boolean;
  canGoStep3: boolean;
  onSelectStep: (step: ExpressBookingStep) => void;
}

const STEPS: Array<{ id: ExpressBookingStep; en: string; ta: string }> = [
  { id: 1, en: 'Service', ta: 'சேவை' },
  { id: 2, en: 'Time', ta: 'நேரம்' },
  { id: 3, en: 'Details', ta: 'விவரம்' },
];

export const BookingProgress: React.FC<BookingProgressProps> = ({
  step,
  lang,
  canGoStep2,
  canGoStep3,
  onSelectStep,
}) => {
  return (
    <nav
      aria-label={lang === 'ta' ? 'முன்பதிவு படிகள்' : 'Booking steps'}
      className="w-full"
    >
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((item) => {
          const isCurrent = item.id === step;
          const isCompleted = item.id < step;
          const isClickable =
            item.id === 1 ||
            (item.id === 2 && canGoStep2) ||
            (item.id === 3 && canGoStep3);

          return (
            <li key={item.id} className="min-w-0">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectStep(item.id)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-full min-h-[44px] px-2.5 py-2 rounded-sm border text-left transition-colors flex items-center gap-2 ${
                  isCurrent
                    ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                    : isCompleted
                    ? 'bg-white border-[#C9A96E] text-[#19241F] hover:bg-[#FAF7F0]'
                    : 'bg-white/70 border-[#E5DED1] text-[#65736C] disabled:opacity-60'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                    isCurrent
                      ? 'bg-[#C9A96E] text-[#062619]'
                      : isCompleted
                      ? 'bg-[#0B3D2E] text-white'
                      : 'bg-[#E5DED1] text-[#65736C]'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.id}
                </span>
                <span className="text-xs sm:text-sm font-semibold truncate">
                  {lang === 'ta' ? item.ta : item.en}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
