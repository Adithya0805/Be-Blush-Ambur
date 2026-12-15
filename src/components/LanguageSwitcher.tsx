import React from 'react';
import { Globe } from 'lucide-react';
import type { PortalLanguage } from '../onboarding/types';

interface LanguageSwitcherProps {
  lang: PortalLanguage;
  onChange: (lang: PortalLanguage) => void;
  tone?: 'emerald' | 'ivory';
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  lang,
  onChange,
  tone = 'emerald',
  compact = false,
}) => {
  const isEmerald = tone === 'emerald';

  return (
    <div
      className={`inline-flex items-center rounded-sm p-0.5 border shrink-0 ${
        isEmerald
          ? 'bg-[#091d16] border-[#c59a38]/40'
          : 'bg-[#f2ebe1] border-[#e2d7c5]'
      }`}
      role="group"
      aria-label="Language switcher"
    >
      {!compact && (
        <Globe
          className={`w-3.5 h-3.5 ml-2 mr-1 hidden sm:inline shrink-0 ${
            isEmerald ? 'text-[#c59a38]' : 'text-[#0f2b22]'
          }`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={`min-h-[32px] px-2.5 rounded-[2px] text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer ${
          lang === 'en'
            ? isEmerald
              ? 'bg-[#c59a38] text-[#0f2b22]'
              : 'bg-[#0f2b22] text-[#faf7f2]'
            : isEmerald
              ? 'text-[#faf7f2]/80 hover:text-white'
              : 'text-[#635a52] hover:text-[#1e1a17]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('ta')}
        aria-pressed={lang === 'ta'}
        className={`min-h-[32px] px-2.5 rounded-[2px] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          lang === 'ta'
            ? isEmerald
              ? 'bg-[#c59a38] text-[#0f2b22]'
              : 'bg-[#0f2b22] text-[#faf7f2]'
            : isEmerald
              ? 'text-[#faf7f2]/80 hover:text-white'
              : 'text-[#635a52] hover:text-[#1e1a17]'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
};
