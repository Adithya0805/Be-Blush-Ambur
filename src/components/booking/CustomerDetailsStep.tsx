import React from 'react';
import { ArrowLeft, ChevronDown, Clock, Loader2, ShieldAlert } from 'lucide-react';
import type { CatalogServiceRecord } from '../../lib/servicesCatalog';
import type { StudioSettingsRecord } from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { BookingErrorState } from './BookingErrorState';
import { BookingSummary } from './BookingSummary';

interface CustomerDetailsStepProps {
  lang: PortalLanguage;
  selectedServices: CatalogServiceRecord[];
  selectedDate: string;
  selectedHour: number | null;
  requiredSlots: number;
  totalMinutes: number;
  totalPriceLabel: string;
  customerName: string;
  customerPhone: string;
  isBridalSelection?: boolean;
  eventPlace?: 'studio' | 'venue';
  eventAddress?: string;
  notes: string;
  notesExpanded: boolean;
  submitting: boolean;
  submitError: string;
  studioSettings: StudioSettingsRecord;
  onChangeName: (val: string) => void;
  onChangePhone: (val: string) => void;
  onChangeEventPlace?: (place: 'studio' | 'venue') => void;
  onChangeEventAddress?: (addr: string) => void;
  onChangeNotes: (val: string) => void;
  onToggleNotes: () => void;
  onEditServices: () => void;
  onEditTime: () => void;
  onSubmit: () => void;
}

export const CustomerDetailsStep: React.FC<CustomerDetailsStepProps> = ({
  lang,
  selectedServices,
  selectedDate,
  selectedHour,
  requiredSlots,
  totalMinutes,
  totalPriceLabel,
  customerName,
  customerPhone,
  isBridalSelection = false,
  eventPlace = 'studio',
  eventAddress = '',
  notes,
  notesExpanded,
  submitting,
  submitError,
  studioSettings,
  onChangeName,
  onChangePhone,
  onChangeEventPlace,
  onChangeEventAddress,
  onChangeNotes,
  onToggleNotes,
  onEditServices,
  onEditTime,
  onSubmit,
}) => {
  const isTa = lang === 'ta';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section aria-labelledby="express-step3-heading" className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1
            id="express-step3-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold text-[#062619] leading-tight"
          >
            {isTa ? 'உங்கள் விவரங்களை உள்ளிடவும்' : 'Complete your request'}
          </h1>
          <p className="text-sm text-[#65736C] mt-1">
            {isTa
              ? 'உங்கள் முன்பதிவு கோரிக்கைக்கு பெயர் மற்றும் மொபைல் எண் மட்டும் போதும்.'
              : 'Only your name and mobile number are needed.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onEditTime}
          className="min-h-[44px] px-3 py-2 rounded-sm border border-[#E5DED1] bg-white text-xs font-semibold text-[#19241F] hover:border-[#0B3D2E] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isTa ? 'நேரம்' : 'Time'}</span>
        </button>
      </div>

      <BookingSummary
        lang={lang}
        selectedServices={selectedServices}
        selectedDate={selectedDate}
        selectedHour={selectedHour}
        requiredSlots={requiredSlots}
        totalMinutes={totalMinutes}
        totalPriceLabel={totalPriceLabel}
        onEditServices={onEditServices}
        onEditTime={onEditTime}
      />

      <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
        <div className="rounded-sm border border-[#E5DED1] bg-white p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="express-customer-name"
              className="block text-xs font-bold uppercase tracking-[0.1em] text-[#19241F]"
            >
              {isTa ? 'உங்கள் பெயர் *' : 'Full Name *'}
            </label>
            <input
              id="express-customer-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              maxLength={80}
              value={customerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder={isTa ? 'உதாரணம்: திவ்யா' : 'e.g. Divya R'}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-sm border border-[#E5DED1] bg-[#FAF7F0] text-base text-[#19241F] placeholder:text-[#65736C] focus:outline-none focus:border-[#0B3D2E]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="express-customer-phone"
              className="block text-xs font-bold uppercase tracking-[0.1em] text-[#19241F]"
            >
              {isTa ? 'மொபைல் / வாட்ஸ்அப் எண் (+91) *' : 'Mobile / WhatsApp Number (+91) *'}
            </label>
            <div className="flex items-stretch">
              <span className="min-h-[48px] px-3 rounded-l-sm border border-r-0 border-[#E5DED1] bg-[#F2ECE0] text-sm font-semibold text-[#19241F] inline-flex items-center select-none">
                +91
              </span>
              <input
                id="express-customer-phone"
                name="tel"
                type="tel"
                inputMode="numeric"
                required
                autoComplete="tel-national"
                maxLength={15}
                value={customerPhone}
                onChange={(e) => onChangePhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-r-sm border border-[#E5DED1] bg-[#FAF7F0] text-base text-[#19241F] placeholder:text-[#65736C] focus:outline-none focus:border-[#0B3D2E] tabular-nums"
              />
            </div>
          </div>

          {/* Bridal / Event Location (only shown for bridal/special-event selections) */}
          {isBridalSelection && onChangeEventPlace && (
            <div className="space-y-2.5 pt-1 border-t border-[#E5DED1]">
              <span className="block text-xs font-bold uppercase tracking-[0.1em] text-[#19241F]">
                {isTa ? 'அலங்கார இடம் *' : 'Bridal Service Location *'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={eventPlace === 'studio'}
                  onClick={() => onChangeEventPlace('studio')}
                  className={`min-h-[44px] px-3 py-2 rounded-sm border text-xs font-semibold cursor-pointer transition-colors ${
                    eventPlace === 'studio'
                      ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                      : 'bg-[#FAF7F0] border-[#E5DED1] text-[#19241F]'
                  }`}
                >
                  {isTa ? 'BE BLUSH ஸ்டுடியோவில்' : 'At BE BLUSH Studio'}
                </button>
                <button
                  type="button"
                  aria-pressed={eventPlace === 'venue'}
                  onClick={() => onChangeEventPlace('venue')}
                  className={`min-h-[44px] px-3 py-2 rounded-sm border text-xs font-semibold cursor-pointer transition-colors ${
                    eventPlace === 'venue'
                      ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                      : 'bg-[#FAF7F0] border-[#E5DED1] text-[#19241F]'
                  }`}
                >
                  {isTa ? 'மண்டபம் / வீட்டு முகவரி' : 'Venue / Home Visit'}
                </button>
              </div>
              {eventPlace === 'venue' && onChangeEventAddress && (
                <div className="space-y-1">
                  <label
                    htmlFor="express-venue-address"
                    className="block text-xs font-semibold text-[#65736C]"
                  >
                    {isTa ? 'மண்டபம் / வீட்டு முகவரி *' : 'Venue / Home Address *'}
                  </label>
                  <input
                    id="express-venue-address"
                    type="text"
                    required
                    maxLength={200}
                    value={eventAddress}
                    onChange={(e) => onChangeEventAddress(e.target.value)}
                    placeholder={
                      isTa
                        ? 'மண்டபம் பெயர், தெரு, ஊர்...'
                        : 'Wedding hall name, street, landmark...'
                    }
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-sm border border-[#E5DED1] bg-[#FAF7F0] text-sm text-[#19241F] placeholder:text-[#65736C] focus:outline-none focus:border-[#0B3D2E]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Collapsed Optional Notes */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onToggleNotes}
              aria-expanded={notesExpanded}
              className="min-h-[40px] text-xs font-semibold text-[#0B3D2E] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{isTa ? '+ விருப்பக் குறிப்பு சேர்க்கவும்' : '+ Add optional note'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${notesExpanded ? 'rotate-180' : ''}`}
              />
            </button>
            {notesExpanded && (
              <div className="mt-2">
                <textarea
                  id="express-customer-notes"
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => onChangeNotes(e.target.value)}
                  placeholder={
                    isTa
                      ? 'முடி / சரும விருப்பம் அல்லது நிகழ்வு விவரம் (விருப்பம்)...'
                      : 'Any hair/skin preference or note (optional)...'
                  }
                  className="w-full p-3 rounded-sm border border-[#E5DED1] bg-[#FAF7F0] text-sm text-[#19241F] placeholder:text-[#65736C] focus:outline-none focus:border-[#0B3D2E]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Honest 3-Hour Hold Notice */}
        <div className="rounded-sm border border-[#E5DED1] bg-white px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#65736C]">
          <Clock className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {isTa
              ? 'இது 3 மணி நேர தற்காலிக முன்பதிவு கோரிக்கை. ஸ்டுடியோ உறுதி செய்த பின்னரே நேரம் இறுதியாகும்.'
              : 'Submits a 3-hour temporary hold request. Your appointment is finalized once confirmed by the studio.'}
          </p>
        </div>

        {submitError && (
          <BookingErrorState
            lang={lang}
            message={submitError}
            studioSettings={studioSettings}
            onRetry={onSubmit}
            retryLabel={isTa ? 'மீண்டும் அனுப்பவும்' : 'Retry Request'}
          />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[52px] px-5 py-3 rounded-sm bg-[#062619] hover:bg-[#0B3D2E] disabled:opacity-60 disabled:cursor-not-allowed text-[#FAF7F0] text-sm font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{isTa ? 'அனுப்புகிறது...' : 'Submitting Request...'}</span>
            </>
          ) : (
            <span>{isTa ? 'முன்பதிவு கோரிக்கை அனுப்பவும்' : 'Request Appointment'}</span>
          )}
        </button>

        <p className="text-[11px] text-center text-[#65736C] flex items-center justify-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5 text-[#C9A96E] shrink-0" />
          <span>
            {isTa
              ? '2 மணி நேரத்திற்கு முன் இலவசமாக மாற்றலாம் அல்லது ரத்து செய்யலாம்.'
              : 'Free reschedule or cancellation up to 2 hours before appointment.'}
          </span>
        </p>
      </form>
    </section>
  );
};
