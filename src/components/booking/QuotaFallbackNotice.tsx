import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { toTelHref, useStudioSettings } from '../../lib/studioSettings';

interface QuotaFallbackNoticeProps {
  lang: PortalLanguage;
  errorMessage?: string;
  whatsappContextText?: string;
  className?: string;
}

export const QuotaFallbackNotice: React.FC<QuotaFallbackNoticeProps> = ({
  lang,
  errorMessage,
  whatsappContextText,
  className = '',
}) => {
  const studio = useStudioSettings();
  const isTa = lang === 'ta';
  const waText =
    whatsappContextText?.trim() ||
    `Hi BE BLUSH Ambur, please help me book or check my appointment.`;
  const waHref = `https://wa.me/${studio.whatsappNumber}?text=${encodeURIComponent(waText)}`;

  return (
    <div
      role="alert"
      className={`rounded-sm bg-[#FFF7EA] border border-[#D4AF37] p-4 space-y-3 text-xs ${className}`}
    >
      <div className="space-y-1">
        <p className="font-bold text-[#7D5F1C] uppercase tracking-[0.12em]">
          {isTa
            ? 'நேரடி அழைப்பு / WhatsApp மூலம் உடனே பதிவு செய்யலாம்'
            : 'INSTANT CALL OR WHATSAPP BOOKING'}
        </p>
        {errorMessage && <p className="text-[#4E5852] leading-relaxed">{errorMessage}</p>}
        <p className="text-[#4E5852]">
          {isTa
            ? 'ஆன்லைன் இணைப்பில் தாமதம் இருந்தால் கீழே உள்ள பொத்தான்களைத் தட்டி ஸ்டுடியோவுடன் உடனே பேசவும்.'
            : 'If online sync is temporarily busy, call or WhatsApp our studio desk directly for immediate assistance.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <a
          href={toTelHref(studio.phonePrimary)}
          className="min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] text-[#E5C158] font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>{isTa ? `அழைக்க ${studio.phonePrimary}` : `Call ${studio.phonePrimary}`}</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="min-h-[44px] px-4 py-2 rounded-sm bg-[#167A4B] text-white font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>{isTa ? 'வாட்ஸ்அப் பதிவு' : 'Book on WhatsApp'}</span>
        </a>
      </div>
    </div>
  );
};
