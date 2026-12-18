import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { isBridalServiceSelection } from '../../lib/bookingService';
import type { DurationValidationResult } from '../../lib/bookingRules';
import { formatDurationCompact } from '../../lib/bookingService';
import {
  CatalogServiceRecord,
  formatServicePriceLocalized,
  getLocalizedCategoryLabel,
  getLocalizedServiceName,
} from '../../lib/servicesCatalog';
import type { PortalLanguage } from '../../onboarding/types';

interface ServiceSelectionStepProps {
  lang: PortalLanguage;
  publishedServices: CatalogServiceRecord[];
  selectedServiceIds: string[];
  selectedServices: CatalogServiceRecord[];
  totalMinutes: number;
  totalPriceLabel: string;
  durationValidation: DurationValidationResult;
  onToggleService: (serviceId: string) => void;
  onRemoveService: (serviceId: string) => void;
  onContinue: () => void;
}

export const ServiceSelectionStep: React.FC<ServiceSelectionStepProps> = ({
  lang,
  publishedServices,
  selectedServiceIds,
  selectedServices,
  totalMinutes,
  totalPriceLabel,
  durationValidation,
  onToggleService,
  onRemoveService,
  onContinue,
}) => {
  const isTa = lang === 'ta';
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showFullCatalog, setShowFullCatalog] = useState<boolean>(false);

  const selectedSet = useMemo(() => new Set(selectedServiceIds), [selectedServiceIds]);

  // Quick Services: ONLY eligible published regular salon services ordered by sort_order (never pad with bridal)
  const quickServices = useMemo(() => {
    const regular = publishedServices.filter((s) => !isBridalServiceSelection(s.id, s.name));
    return [...regular].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)).slice(0, 6);
  }, [publishedServices]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const svc of publishedServices) {
      if (svc.categoryId && !seen.has(svc.categoryId)) {
        seen.add(svc.categoryId);
        list.push(svc.categoryId);
      }
    }
    return list;
  }, [publishedServices]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || activeCategory !== 'all' || showFullCatalog;

  const displayedServices = useMemo(() => {
    if (!isFiltering) return quickServices;
    return publishedServices.filter((svc) => {
      if (activeCategory !== 'all' && svc.categoryId !== activeCategory) return false;
      if (!normalizedQuery) return true;
      const en = svc.name.toLowerCase();
      const ta = getLocalizedServiceName(svc, 'ta').toLowerCase();
      const cat = (svc.categoryLabel || '').toLowerCase();
      return (
        en.includes(normalizedQuery) ||
        ta.includes(normalizedQuery) ||
        cat.includes(normalizedQuery)
      );
    });
  }, [isFiltering, quickServices, publishedServices, activeCategory, normalizedQuery]);

  const canContinue = selectedServices.length > 0 && durationValidation.valid;

  return (
    <section aria-labelledby="express-step1-heading" className="space-y-5">
      <div>
        <h1
          id="express-step1-heading"
          className="font-serif text-2xl sm:text-3xl font-semibold text-[#062619] leading-tight"
        >
          {isTa ? 'இன்று உங்களுக்கு என்ன சேவை வேண்டும்?' : 'What would you like today?'}
        </h1>
        <p className="text-sm text-[#65736C] mt-1">
          {isTa
            ? 'ஒன்று அல்லது அதற்கு மேற்பட்ட சேவைகளைத் தேர்ந்தெடுக்கவும்.'
            : 'Tap one or more services to see open appointment times.'}
        </p>
      </div>

      {/* Instant EN / TA Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#65736C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            isTa
              ? 'சேவையைத் தேடுங்கள் (எ.கா. Facial, த்ரெடிங், Keratin)...'
              : 'Search services in English or Tamil...'
          }
          aria-label={isTa ? 'சேவையைத் தேடுங்கள்' : 'Search services'}
          className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-sm border border-[#E5DED1] bg-white text-sm text-[#19241F] placeholder:text-[#65736C] focus:outline-none focus:border-[#0B3D2E]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={isTa ? 'தேடலை அழி' : 'Clear search'}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#65736C] hover:text-[#19241F] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Optional Category Filter Chips */}
      {categories.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`min-h-[44px] px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#062619] border-[#062619] text-white'
                : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
            }`}
          >
            {isTa ? 'விரைவு சேவைகள்' : showFullCatalog ? 'All Categories' : 'Quick Services'}
          </button>
          {categories.map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setActiveCategory(catId)}
              className={`min-h-[44px] px-3.5 py-2 rounded-sm text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                activeCategory === catId
                  ? 'bg-[#062619] border-[#062619] text-white'
                  : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
              }`}
            >
              {getLocalizedCategoryLabel(catId as any, catId, lang)}
            </button>
          ))}
        </div>
      )}

      {/* Selected Chips (Easy Removal) */}
      {selectedServices.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {selectedServices.map((svc) => (
            <button
              key={svc.id}
              type="button"
              onClick={() => onRemoveService(svc.id)}
              className="min-h-[38px] px-3 py-1.5 rounded-sm bg-[#0B3D2E]/10 border border-[#0B3D2E]/30 text-[#062619] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span className="truncate max-w-[200px]">{getLocalizedServiceName(svc, lang)}</span>
              <X className="w-3.5 h-3.5 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#65736C]">
          {isFiltering
            ? isTa
              ? `சேவைகள் (${displayedServices.length})`
              : `Services (${displayedServices.length})`
            : isTa
            ? 'விரைவு சேவைகள்'
            : 'Quick Services'}
        </h2>
        {!normalizedQuery && activeCategory === 'all' && publishedServices.length > 6 && (
          <button
            type="button"
            onClick={() => setShowFullCatalog((v) => !v)}
            className="min-h-[36px] px-2 text-xs font-semibold text-[#0B3D2E] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>
              {showFullCatalog
                ? isTa
                  ? 'விரைவு சேவைகள் மட்டும்'
                  : 'Show Quick Services'
                : isTa
                ? `அனைத்து சேவைகளும் (${publishedServices.length})`
                : `Browse all (${publishedServices.length})`}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showFullCatalog ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {/* Service Cards */}
      {publishedServices.length === 0 ? (
        <div className="rounded-sm border border-[#E5DED1] bg-white p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#19241F]">
            {isTa
              ? 'தற்போது ஆன்லைன் சேவைகள் எதுவும் இல்லை.'
              : 'No services are currently published for online booking.'}
          </p>
          <p className="text-xs text-[#65736C]">
            {isTa
              ? 'தயவுசெய்து எங்கள் ஸ்டுடியோவை நேரடியாக தொடர்பு கொள்ளவும்.'
              : 'Please contact our studio directly for assistance.'}
          </p>
        </div>
      ) : displayedServices.length === 0 ? (
        <div className="rounded-sm border border-[#E5DED1] bg-white p-6 text-center space-y-2">
          <p className="text-sm font-medium text-[#19241F]">
            {isTa ? 'பொருந்தும் சேவைகள் எதுவும் இல்லை.' : 'No matching services found.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
            className="min-h-[44px] px-4 py-2 rounded-sm border border-[#E5DED1] text-xs font-semibold text-[#0B3D2E] cursor-pointer"
          >
            {isTa ? 'அனைத்தையும் காட்டு' : 'Reset filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {displayedServices.map((svc) => {
            const selected = selectedSet.has(svc.id);
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => onToggleService(svc.id)}
                aria-pressed={selected}
                className={`w-full min-h-[68px] p-3.5 rounded-sm border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  selected
                    ? 'bg-[#062619] border-[#062619] text-[#FAF7F0]'
                    : 'bg-white border-[#E5DED1] text-[#19241F] hover:border-[#C9A96E]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold leading-snug break-words">
                    {getLocalizedServiceName(svc, lang)}
                  </p>
                  <div
                    className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums ${
                      selected ? 'text-[#E5DED1]' : 'text-[#65736C]'
                    }`}
                  >
                    <span className="font-semibold">
                      {formatServicePriceLocalized(svc.price, Boolean(svc.isOnwards), lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{formatDurationCompact(svc.estimatedMinutes)}</span>
                    </span>
                  </div>
                </div>
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                    selected
                      ? 'bg-[#C9A96E] border-[#C9A96E] text-[#062619]'
                      : 'bg-[#FAF7F0] border-[#E5DED1] text-[#062619]'
                  }`}
                >
                  {selected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* >360m Duration Guidance */}
      {!durationValidation.valid && durationValidation.reason === 'exceeds_max_duration' && (
        <div
          role="alert"
          className="rounded-sm border border-[#C9A96E] bg-[#FFF9EB] p-3.5 flex items-start gap-2.5 text-xs text-[#6B4E16]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#9E7828]" />
          <p className="leading-relaxed break-words">
            {isTa ? durationValidation.messageTa : durationValidation.messageEn}
          </p>
        </div>
      )}

      {/* Sticky Bottom Summary + Choose Time CTA */}
      <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-sm border-t sm:border border-[#E5DED1] sm:rounded-sm flex items-center justify-between gap-3">
        <div className="min-w-0">
          {selectedServices.length > 0 ? (
            <>
              <p className="text-xs text-[#65736C] tabular-nums truncate">
                {selectedServices.length}{' '}
                {isTa
                  ? 'தேர்ந்தெடுக்கப்பட்டது'
                  : selectedServices.length === 1
                  ? 'service'
                  : 'services'}{' '}
                · {formatDurationCompact(totalMinutes)}
              </p>
              <p className="text-base font-bold text-[#062619] tabular-nums">{totalPriceLabel}</p>
            </>
          ) : (
            <p className="text-xs sm:text-sm text-[#65736C]">
              {isTa ? 'தொடர ஒரு சேவையைத் தேர்ந்தெடுக்கவும்' : 'Select a service to continue'}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!canContinue}
          onClick={onContinue}
          className="min-h-[46px] px-5 py-2.5 rounded-sm bg-[#C9A96E] hover:bg-[#B89557] disabled:opacity-45 disabled:cursor-not-allowed text-[#062619] text-xs sm:text-sm font-bold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
        >
          <span>{isTa ? 'நேரத்தைத் தேர்ந்தெடுக்கவும்' : 'Choose Time'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </section>
  );
};
