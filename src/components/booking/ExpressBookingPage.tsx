import React, { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { useBookingFlow } from '../../hooks/useBookingFlow';
import {
  getLocalizedServiceName,
  usePublishedServicesCatalog,
  usePublicServicesSyncStatus,
} from '../../lib/servicesCatalog';
import type { PortalLanguage } from '../../onboarding/types';
import { BeBlushOfficialLogo } from '../BeBlushOfficialLogo';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { AvailabilitySelectionStep } from './AvailabilitySelectionStep';
import { BookingProgress } from './BookingProgress';
import { BookingSuccess } from './BookingSuccess';
import { CustomerDetailsStep } from './CustomerDetailsStep';
import { MyBookingModal } from './MyBookingModal';
import { ServiceSelectionStep } from './ServiceSelectionStep';
import { WaitlistCard } from './WaitlistCard';

export interface ExpressBookingPageProps {
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  preselectedServiceId?: string;
  preselectedNotes?: string;
  bagServiceIds?: string[];
  onClearBag?: () => void;
  onBackHome: () => void;
}

export const ExpressBookingPage: React.FC<ExpressBookingPageProps> = ({
  lang,
  onChangeLang,
  preselectedServiceId,
  preselectedNotes,
  bagServiceIds = [],
  onClearBag,
  onBackHome,
}) => {
  const isTa = lang === 'ta';
  const publishedServices = usePublishedServicesCatalog();
  const catalogueSyncStatus = usePublicServicesSyncStatus();
  const flow = useBookingFlow({
    lang,
    publishedServices,
    catalogueSyncStatus,
    preselectedServiceId,
    preselectedNotes,
    bagServiceIds,
    onClearBag,
  });

  const [myBookingOpen, setMyBookingOpen] = useState<boolean>(false);
  const [myBookingRef, setMyBookingRef] = useState<string>('');
  const [myBookingPhone, setMyBookingPhone] = useState<string>('');
  const [waitlistOpen, setWaitlistOpen] = useState<boolean>(false);

  const primaryService = flow.selectedServices[0];

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#19241F] flex flex-col">
      {/* Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#E5DED1]">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[44px] px-2.5 py-1.5 rounded-sm text-xs font-semibold text-[#19241F] hover:bg-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{isTa ? 'முகப்பு' : 'Home'}</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            aria-label="BE BLUSH Home"
            className="flex items-center justify-center shrink-0 cursor-pointer"
          >
            <BeBlushOfficialLogo className="h-9 w-auto" />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMyBookingRef('');
                setMyBookingPhone('');
                setMyBookingOpen(true);
              }}
              className="min-h-[44px] px-2.5 py-1.5 rounded-sm border border-[#E5DED1] bg-white hover:border-[#C9A96E] text-xs font-semibold text-[#062619] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#C9A96E]" />
              <span className="hidden sm:inline">
                {isTa ? 'என் முன்பதிவு' : 'My Booking'}
              </span>
            </button>

            <LanguageSwitcher lang={lang} onChange={onChangeLang} />
          </div>
        </div>
      </header>

      {/* Main Express Flow */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-5 sm:py-8 space-y-5">
        {flow.confirmedBooking ? (
          <BookingSuccess
            lang={lang}
            booking={flow.confirmedBooking}
            onViewMyBooking={(ref, phone) => {
              setMyBookingRef(ref);
              setMyBookingPhone(phone);
              setMyBookingOpen(true);
            }}
            onBookAnother={flow.resetForNewBooking}
            onReturnHome={onBackHome}
          />
        ) : (
          <>
            <BookingProgress
              step={flow.step}
              lang={lang}
              canGoStep2={flow.selectedServices.length > 0 && flow.durationValidation.valid}
              canGoStep3={flow.selectedServices.length > 0 && flow.selectedHour !== null}
              onSelectStep={flow.goToStep}
            />

            {flow.catalogueRevalidation.hasChanges && (
              <div
                role="alert"
                className="rounded-sm border border-amber-300 bg-amber-50 p-4 space-y-2.5 text-sm text-amber-950"
              >
                <p className="font-semibold">
                  {isTa
                    ? 'நீங்கள் தேர்ந்தெடுத்த சேவை விவரங்கள் புதுப்பிக்கப்பட்டுள்ளன'
                    : 'Your selected service details have changed'}
                </p>
                <ul className="space-y-1 text-xs">
                  {flow.catalogueRevalidation.issues.map((issue) => {
                    const label = isTa && issue.nameTa ? issue.nameTa : issue.name;
                    if (issue.kinds.includes('unpublished')) {
                      return (
                        <li key={issue.id}>
                          <strong>{label}</strong>:{' '}
                          {isTa
                            ? 'இந்த சேவை தற்போது ஆன்லைன் முன்பதிவில் இல்லை.'
                            : 'This service is no longer available for online booking.'}
                        </li>
                      );
                    }
                    const parts: string[] = [];
                    if (issue.kinds.includes('missing-snapshot')) {
                      parts.push(
                        isTa
                          ? 'தற்போதைய விலை மற்றும் கால அளவைச் சரிபார்த்து ஏற்கவும்.'
                          : 'Please review and confirm the current price and duration.'
                      );
                    }
                    if (issue.kinds.includes('price-changed') && issue.previousPrice !== null) {
                      parts.push(
                        isTa
                          ? `விலை: ₹${issue.previousPrice.toLocaleString('en-IN')} → ₹${(issue.currentPrice ?? 0).toLocaleString('en-IN')}`
                          : `Price: ₹${issue.previousPrice.toLocaleString('en-IN')} → ₹${(issue.currentPrice ?? 0).toLocaleString('en-IN')}`
                      );
                    }
                    if (issue.kinds.includes('duration-changed') && issue.previousMinutes !== null) {
                      parts.push(
                        isTa
                          ? `கால அளவு: ${issue.previousMinutes} நிமி → ${issue.currentMinutes ?? 0} நிமி`
                          : `Duration: ${issue.previousMinutes} min → ${issue.currentMinutes ?? 0} min`
                      );
                    }
                    if (issue.kinds.includes('resource-changed') && issue.previousResource && issue.currentResource) {
                      parts.push(
                        isTa
                          ? `இருக்கை வகை: ${issue.previousResource} → ${issue.currentResource}`
                          : `Resource: ${issue.previousResource} → ${issue.currentResource}`
                      );
                    }
                    return (
                      <li key={issue.id}>
                        <strong>{label}</strong>: {parts.join(' · ')}
                      </li>
                    );
                  })}
                </ul>
                {flow.catalogueRevalidation.requiresSlotReselection && (
                  <p className="text-xs text-amber-900">
                    {isTa
                      ? 'புதிய கால அளவு அல்லது சேவை மாற்றம் காரணமாக நேரத்தை மீண்டும் தேர்ந்தெடுக்க வேண்டும்.'
                      : 'Because the duration or availability changed, please select a new time slot after reviewing.'}
                  </p>
                )}
                <button
                  type="button"
                  onClick={flow.acknowledgeCatalogueChanges}
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-[#062619] hover:bg-[#0B3D2E] text-white text-xs font-semibold cursor-pointer"
                >
                  {isTa
                    ? 'புதுப்பித்த விவரங்களை ஏற்று தொடரவும்'
                    : 'Review & accept updated details'}
                </button>
              </div>
            )}

            {flow.step === 1 && (
              <ServiceSelectionStep
                lang={lang}
                publishedServices={publishedServices}
                selectedServiceIds={flow.selectedServiceIds}
                selectedServices={flow.selectedServices}
                totalMinutes={flow.totalMinutes}
                totalPriceLabel={flow.totalPriceLabel}
                durationValidation={flow.durationValidation}
                onToggleService={flow.toggleService}
                onRemoveService={flow.removeService}
                onContinue={() => flow.goToStep(2)}
              />
            )}

            {flow.step === 2 && (
              <AvailabilitySelectionStep
                lang={lang}
                todayStr={flow.todayStr}
                tomorrowStr={flow.tomorrowStr}
                selectedDate={flow.selectedDate}
                selectedHour={flow.selectedHour}
                totalMinutes={flow.totalMinutes}
                loading={flow.availability.loading}
                streamError={flow.availability.streamError}
                holidayInfo={flow.availability.holidayInfo}
                availableSlots={flow.availability.availableSlots}
                earliestSlot={flow.availability.earliestSlot}
                slotConflictNotice={flow.slotConflictNotice}
                studioSettings={flow.studioSettings}
                onSelectDate={flow.selectDate}
                onSelectTime={flow.selectTimeSlot}
                onRetryAvailability={flow.availability.retry}
                onOpenWaitlist={() => setWaitlistOpen(true)}
                onBack={() => flow.goToStep(1)}
                onContinue={() => flow.goToStep(3)}
              />
            )}

            {flow.step === 3 && (
              <CustomerDetailsStep
                lang={lang}
                selectedServices={flow.selectedServices}
                selectedDate={flow.selectedDate}
                selectedHour={flow.selectedHour}
                requiredSlots={flow.requiredSlots}
                totalMinutes={flow.totalMinutes}
                totalPriceLabel={flow.totalPriceLabel}
                customerName={flow.customerName}
                customerPhone={flow.customerPhone}
                isBridalSelection={flow.isBridalSelection}
                eventPlace={flow.eventPlace}
                eventAddress={flow.eventAddress}
                notes={flow.notes}
                notesExpanded={flow.notesExpanded}
                submitting={flow.submitting}
                submitError={flow.submitError}
                studioSettings={flow.studioSettings}
                onChangeName={flow.setCustomerName}
                onChangePhone={flow.setCustomerPhone}
                onChangeEventPlace={flow.setEventPlace}
                onChangeEventAddress={flow.setEventAddress}
                onChangeNotes={flow.setNotes}
                onToggleNotes={() => flow.setNotesExpanded((v) => !v)}
                onEditServices={() => flow.goToStep(1)}
                onEditTime={() => flow.goToStep(2)}
                onSubmit={flow.submitBooking}
              />
            )}

            {waitlistOpen && primaryService && (
              <WaitlistCard
                lang={lang}
                date={flow.selectedDate}
                chairId={flow.selectedChairId}
                initialWindow="any"
                serviceId={primaryService.id}
                serviceIds={flow.selectedServiceIds}
                serviceName={
                  flow.selectedServices.length === 1
                    ? getLocalizedServiceName(primaryService, lang)
                    : flow.selectedServices
                        .map((s) => getLocalizedServiceName(s, lang))
                        .join(' + ')
                }
                priceLabel={flow.totalPriceLabel}
                estimatedMinutes={flow.totalMinutes || 60}
                slotCount={flow.requiredSlots}
                initialName={flow.customerName}
                initialPhone={flow.customerPhone}
                onClose={() => setWaitlistOpen(false)}
              />
            )}
          </>
        )}
      </main>

      <MyBookingModal
        isOpen={myBookingOpen}
        lang={lang}
        initialRef={myBookingRef}
        initialPhone={myBookingPhone}
        onClose={() => setMyBookingOpen(false)}
      />
    </div>
  );
};
