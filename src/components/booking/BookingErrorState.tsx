import React from 'react';
import { AlertCircle, MessageCircle, PhoneCall, RotateCw } from 'lucide-react';
import { toTelHref, StudioSettingsRecord } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';

interface BookingErrorStateProps {
  lang: PortalLanguage;
  message: string;
  studioSettings: StudioSettingsRecord;
  onRetry?: () => void;
  retryLabel?: string;
}

export const BookingErrorState: React.FC<BookingErrorStateProps> = ({
  lang,
  message,
  studioSettings,
  onRetry,
  retryLabel,
}) => {
  const isTa = lang === 'ta';

  return (
    <div
      role="alert"
      className="rounded-sm border border-[#B91C1C]/30 bg-[#FEF2F2] p-4 space-y-3 text-[#7F1D1D]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#B91C1C]" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold break-words">{message}</p>
          <p className="text-xs text-[#991B1B]/90">
            {isTa
              ? 'உங்கள் தேர்ந்தெடுத்த சேவைகள் பாதுகாக்கப்பட்டுள்ளன. மீண்டும் முயற்சிக்கவும் அல்லது எங்களை நேரடியாக தொடர்பு கொள்ளவும்.'
              : 'Your selected services are preserved. Please try again or reach the studio directly.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] hover:bg-[#0B3D2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{retryLabel || (isTa ? 'மீண்டும் முயற்சிக்கவும்' : 'Try Again')}</span>
          </button>
        )}

        <a
          href={`https://wa.me/${studioSettings.whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          className="min-h-[44px] px-3.5 py-2 rounded-sm bg-[#167A4B] hover:bg-[#13653E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </a>

        <a
          href={toTelHref(studioSettings.whatsappNumber)}
          className="min-h-[44px] px-3.5 py-2 rounded-sm border border-[#E5DED1] bg-white text-[#19241F] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>{isTa ? 'அழைக்கவும்' : 'Call Us'}</span>
        </a>
      </div>
    </div>
  );
};
