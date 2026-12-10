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
      className={`inline-flex items-center rounded-full p-0.5 border shrink-0 ${
        isEmerald
          ? 'bg-[#002b26] border-[#d6ad45]/35'
          : 'bg-surface-container-lowest border-outline-variant/60'
      }`}
      role="group"
      aria-label="Language switcher"
    >
      {!compact && (
        <Globe
          className={`w-3.5 h-3.5 ml-2 mr-1 hidden sm:inline shrink-0 ${
            isEmerald ? 'text-[#d6ad45]' : 'text-primary'
          }`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={`min-h-[34px] px-2.5 sm:px-3 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          lang === 'en'
            ? isEmerald
              ? 'bg-[#d6ad45] text-[#003b35]'
              : 'bg-primary text-on-primary'
            : isEmerald
            ? 'text-[#f8f5ec]/85 hover:text-[#ffffff]'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('ta')}
        aria-pressed={lang === 'ta'}
        className={`min-h-[34px] px-2.5 sm:px-3 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
          lang === 'ta'
            ? isEmerald
              ? 'bg-[#d6ad45] text-[#003b35]'
              : 'bg-primary text-on-primary'
            : isEmerald
            ? 'text-[#f8f5ec]/85 hover:text-[#ffffff]'
            : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
};
