import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  X,
  Heart,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Phone,
  Calendar,
  MapPin,
} from 'lucide-react';
import { GALLERY_ITEMS, GalleryCategory, GalleryLook } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';
import { LUXURY_EASE } from './EditorialMotion';

interface GalleryHubProps {
  lang: PortalLanguage;
  savedLookIds: string[];
  onToggleSave: (id: string) => void;
  onSelectLook: (look: GalleryLook) => void;
  onOpenBooking: (preselectedService?: string) => void;
  onBackHome?: () => void;
}

export const GalleryHub: React.FC<GalleryHubProps> = ({
  lang,
  savedLookIds,
  onToggleSave,
  onSelectLook,
  onOpenBooking,
  onBackHome,
}) => {
  const copy = SITE_COPY[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<GalleryCategory | 'saved'>('all');
  const [visibleLimit, setVisibleLimit] = useState(6);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filterOptions: Array<{ id: GalleryCategory | 'saved'; label: string }> = [
    { id: 'all', label: copy.gallery.allStyles },
    { id: 'bridal', label: copy.gallery.bridalMakeup },
    { id: 'hair', label: copy.gallery.hairStyling },
    { id: 'skincare', label: copy.gallery.skinCare },
    { id: 'transformations', label: copy.gallery.transformations },
    { id: 'salon', label: copy.gallery.salonExperience },
  ];

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return GALLERY_ITEMS.filter((item) => {
      const matchesFilter =
        activeFilter === 'all'
          ? true
          : activeFilter === 'saved'
          ? savedLookIds.includes(item.id)
          : item.category === activeFilter;

      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.categoryLabel.toLowerCase().includes(query) ||
        item.finishBadge.toLowerCase().includes(query);

      return matchesFilter && matchesQuery;
    });
  }, [activeFilter, savedLookIds, searchQuery]);

  const displayedItems = filteredItems.slice(0, visibleLimit);
  const hasMore = displayedItems.length < filteredItems.length;

  const handleReset = () => {
    setSearchQuery('');
    setActiveFilter('all');
    setVisibleLimit(6);
  };

  return (
    <div className="flex flex-col w-full bg-surface">
      {/* Emerald Header Strip */}
      <section className="w-full emerald-luxury-surface text-[#f8f5ec] py-12 lg:py-16 border-b border-[#d6ad45]/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b7c7b5] hover:text-[#d6ad45] transition-colors mb-5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.homeSummary.backToHome}</span>
            </button>
          )}
          <p className="text-xs uppercase tracking-[0.15em] text-[#d6ad45] font-semibold mb-2">
            {copy.gallery.kicker}
          </p>
          <h1 className="font-serif-display text-[clamp(2rem,4vw,3.25rem)] leading-tight font-semibold text-white text-balance max-w-2xl">
            {copy.gallery.title}
          </h1>
          <p className="text-sm sm:text-base text-[#f8f5ec]/85 mt-3 max-w-2xl leading-relaxed">
            {copy.gallery.subtitle}
          </p>
          <p className="text-xs text-[#b7c7b5] mt-3">
            Curated studio portfolio references — real salon client photography will be featured as
            uploads are approved by BE BLUSH.
          </p>
        </div>
      </section>

      {/* Search & 5-Category Filter Bar */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pt-8 pb-4">
        <div className="bg-surface-container-lowest p-3 rounded-2xl border border-outline-variant/60 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1 flex items-center bg-surface rounded-xl px-4 py-2 border border-outline-variant/50 focus-within:border-primary">
            <Search className="w-4 h-4 text-on-surface-variant mr-2.5 shrink-0" />
            <label className="sr-only" htmlFor="gallery-search-input">
              {copy.gallery.searchPlaceholder}
            </label>
            <input
              ref={searchInputRef}
              id="gallery-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.gallery.searchPlaceholder}
              className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none min-h-[32px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="p-1.5 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div
          className="flex items-center gap-2 overflow-x-auto py-4 no-scrollbar"
          role="tablist"
          aria-label="Gallery categories"
        >
          {filterOptions.map((opt) => {
            const isActive = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(opt.id)}
                className={`shrink-0 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface border-outline-variant/60 hover:border-primary/60'
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {savedLookIds.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveFilter('saved')}
              className={`shrink-0 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums border ${
                activeFilter === 'saved'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant/60 hover:border-primary/60'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-[#d6ad45]" />
              <span>
                {copy.gallery.saved} ({savedLookIds.length})
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Responsive Portfolio Grid */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pb-16">
        {displayedItems.length === 0 ? (
          <div className="py-16 px-6 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/55">
            <h2 className="font-serif-display text-xl font-semibold text-on-surface">
              {copy.gallery.noResultsTitle}
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              {copy.gallery.resetFilters}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedItems.map((item, idx) => {
                const isSaved = savedLookIds.includes(item.id);
                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -3 }}
                    transition={{
                      duration: 0.42,
                      delay: Math.min(idx * 0.05, 0.25),
                      ease: LUXURY_EASE,
                    }}
                    className="group flex flex-col bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/60 hover:border-[#d6ad45] transition-colors"
                  >
                    {/* Image / Lightbox Trigger */}
                    <div
                      onClick={() => onSelectLook(item)}
                      className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container cursor-pointer"
                    >
                      {item.customVisual === 'eye-artistry' ? (
                        <EyeArtistryVisual className="group-hover:scale-[1.03] transition-transform duration-500" />
                      ) : (
                        <ResilientImage
                          src={item.image || ''}
                          alt={item.imageAlt}
                          fallbackTitle={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#002b26]/75 via-transparent to-black/15 pointer-events-none" />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(item.id);
                        }}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#003b35]/85 backdrop-blur-sm flex items-center justify-center border border-[#d6ad45]/35 hover:scale-105 transition-transform cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isSaved ? 'fill-[#d6ad45] text-[#d6ad45]' : 'text-[#f8f5ec]'
                          }`}
                        />
                      </button>

                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-[#f8f5ec]">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#d6ad45]" />
                          <span className="truncate max-w-[180px]">{item.location}</span>
                        </span>
                        <span className="text-[11px] text-[#b7c7b5]">{item.durationOrTier}</span>
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-5 flex flex-col flex-1 justify-between">
                      <div>
                        <p className="text-xs text-tertiary font-semibold mb-1.5">
                          {item.categoryLabel}
                          <span aria-hidden="true" className="mx-1.5 text-outline-variant">
                            ·
                          </span>
                          <span className="text-on-surface-variant font-medium">
                            {item.finishBadge}
                          </span>
                        </p>

                        <h2
                          onClick={() => onSelectLook(item)}
                          className="font-serif-display text-lg font-semibold text-on-surface group-hover:text-primary transition-colors cursor-pointer"
                        >
                          {item.title}
                        </h2>

                        <p className="text-sm text-on-surface-variant mt-1.5 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-outline-variant/45 flex items-center justify-between gap-3">
                        <div className="flex flex-col">
                          <span className="text-[11px] text-on-surface-variant">
                            {item.priceUnitLabel}
                          </span>
                          <span className="font-serif-display text-lg font-semibold text-primary tabular-nums">
                            {item.priceLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectLook(item)}
                          className="min-h-[40px] px-4 py-2 rounded-full bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <span>{copy.gallery.viewDetails}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            {/* Load More Control */}
            <div className="mt-10 flex flex-col items-center">
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 3)}
                  className="min-h-[46px] px-7 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-4 h-4 text-[#d6ad45]" />
                  <span>{copy.gallery.loadMore}</span>
                </button>
              ) : filteredItems.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(6)}
                  className="min-h-[42px] px-6 py-2 rounded-full border border-outline-variant/70 text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copy.gallery.showFewer}
                </button>
              ) : null}
            </div>
          </>
        )}
      </section>

      {/* Emerald Consultation CTA Banner */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pb-16">
        <div className="bg-[#003b35] text-[#f8f5ec] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border border-[#d6ad45]/30">
          <div className="lg:col-span-8">
            <p className="text-xs uppercase tracking-[0.14em] text-[#d6ad45] font-semibold mb-1.5">
              Personalised Studio Consultation
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-white">
              Ready to plan your bridal or salon look?
            </h2>
            <p className="text-sm sm:text-base text-[#f8f5ec]/85 mt-2 max-w-xl leading-relaxed">
              Visit BE BLUSH at S.K. Road, Krishnapuram, Ambur to personalise your makeup finish,
              saree drape, and skin preparation schedule.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
            <button
              type="button"
              onClick={() => onOpenBooking('hd-bridal')}
              className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>{copy.nav.bookAppointment}</span>
            </button>
            <a
              href="tel:+918825438080"
              className="min-h-[46px] px-6 py-3 rounded-full border border-[#b7c7b5]/50 hover:border-[#d6ad45] text-[#f8f5ec] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#d6ad45]" />
              <span>+91 88254 38080</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
