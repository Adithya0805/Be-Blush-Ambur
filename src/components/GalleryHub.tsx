import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  X,
  Heart,
  ArrowRight,
  RotateCw,
  Phone,
  Calendar,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { GALLERY_ITEMS, GalleryCategory, GalleryLook } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { HOME_IMAGES } from '../data/reineHomeData';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';
import {
  EditorialImageReveal,
  EditorialReveal,
  EditorialSubPageHero,
  LUXURY_EASE,
  LUXURY_SPRING,
} from './EditorialMotion';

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
    <div className="flex flex-col w-full porcelain-canvas min-h-screen">
      {/* Full-Bleed Editorial Lookbook Hero */}
      <EditorialSubPageHero
        kicker={copy.gallery.kicker}
        title={copy.gallery.title}
        subtitle={copy.gallery.subtitle}
        footnote="Curated studio portfolio references — real salon client photography will be featured as uploads are approved by BE BLUSH."
        imageSrc={HOME_IMAGES.floralBun}
        imageAlt="BE BLUSH bridal floral hair styling and lookbook portfolio in Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={
          onBackHome ??
          (() => {
            window.location.hash = 'home';
          })
        }
        action={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: LUXURY_EASE }}
            onClick={() => onOpenBooking('hd-bridal')}
            className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </motion.button>
        }
      />

      {/* Architectural Search & Category Filter Bar */}
      <section className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-12 pb-6">
        <div className="bg-white border border-outline-variant/50 shadow-[0_16px_44px_-28px_rgba(0,40,35,0.14)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-xl flex items-center porcelain-canvas px-4 py-2 border border-outline-variant/65 focus-within:border-primary transition-colors">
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
                className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none min-h-[34px]"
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

            <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
              <span className="font-semibold text-on-surface">{filteredItems.length}</span>{' '}
              {filteredItems.length === 1 ? 'curated look' : 'curated looks'}
            </p>
          </div>

          {/* Segmented Architectural Category Controls */}
          <div
            className="flex items-center gap-2 overflow-x-auto pt-3 pb-1 border-t border-outline-variant/40 no-scrollbar"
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
                  className={`relative shrink-0 min-h-[40px] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? 'text-[#f8f5ec] border-[#003b35]'
                      : 'porcelain-canvas text-on-surface-variant border-outline-variant/55 hover:border-primary/60 hover:text-primary'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="gallery-active-filter"
                      transition={LUXURY_SPRING}
                      className="absolute inset-0 bg-[#003b35]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}

            {savedLookIds.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === 'saved'}
                onClick={() => setActiveFilter('saved')}
                className={`relative shrink-0 min-h-[40px] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums border ${
                  activeFilter === 'saved'
                    ? 'text-[#f8f5ec] border-[#003b35]'
                    : 'porcelain-canvas text-on-surface-variant border-outline-variant/55 hover:border-primary/60'
                }`}
              >
                {activeFilter === 'saved' && (
                  <motion.span
                    layoutId="gallery-active-filter"
                    transition={LUXURY_SPRING}
                    className="absolute inset-0 bg-[#003b35]"
                  />
                )}
                <Heart className="w-3.5 h-3.5 text-[#d6ad45] relative z-10" />
                <span className="relative z-10">
                  {copy.gallery.saved} ({savedLookIds.length})
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Editorial Lookbook Grid */}
      <section className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        {displayedItems.length === 0 ? (
          <div className="py-16 px-6 text-center bg-white border border-outline-variant/55">
            <h2 className="font-editorial text-2xl font-medium text-on-surface">
              {copy.gallery.noResultsTitle}
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="editorial-btn-solid mt-6 min-h-[44px] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
            >
              {copy.gallery.resetFilters}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
              {displayedItems.map((item, idx) => {
                const isSaved = savedLookIds.includes(item.id);
                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4 }}
                    transition={{
                      duration: 0.44,
                      delay: Math.min(idx * 0.055, 0.28),
                      ease: LUXURY_EASE,
                    }}
                    className="luxury-card-surface group relative flex flex-col bg-white overflow-hidden border border-outline-variant/50 hover:border-[#d6ad45]"
                  >
                    {/* Curtain-Revealed Editorial Portrait */}
                    <div
                      onClick={() => onSelectLook(item)}
                      className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container cursor-pointer"
                    >
                      <EditorialImageReveal className="w-full h-full">
                        {item.customVisual === 'eye-artistry' ? (
                          <EyeArtistryVisual className="group-hover:scale-[1.04] transition-transform duration-700 ease-out" />
                        ) : (
                          <ResilientImage
                            src={item.image || ''}
                            alt={item.imageAlt}
                            fallbackTitle={item.title}
                            className="w-full h-full object-cover object-top group-hover:scale-[1.045] transition-transform duration-700 ease-out"
                          />
                        )}
                      </EditorialImageReveal>

                      <div className="absolute inset-0 bg-gradient-to-t from-[#00211d]/75 via-transparent to-black/10 pointer-events-none" />

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.08 }}
                        whileTap={{ scale: 0.86 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(item.id);
                        }}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                        className="absolute top-3.5 right-3.5 w-10 h-10 bg-[#002823]/80 backdrop-blur-sm flex items-center justify-center border border-[#d6ad45]/40 cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 transition-colors ${
                            isSaved ? 'fill-[#d6ad45] text-[#d6ad45]' : 'text-[#f8f5ec]'
                          }`}
                        />
                      </motion.button>

                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#f8f5ec]">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#d6ad45]" />
                          <span className="truncate max-w-[180px]">{item.location}</span>
                        </span>
                        <span className="text-[11px] text-[#e6e9e4]">{item.durationOrTier}</span>
                      </div>
                    </div>

                    {/* Editorial Card Details */}
                    <div className="p-6 flex flex-col flex-1 justify-between">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-tertiary font-semibold mb-2">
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
                          className="font-editorial text-xl sm:text-[1.45rem] leading-snug font-semibold text-on-surface group-hover:text-primary transition-colors cursor-pointer"
                        >
                          {item.title}
                        </h2>

                        <p className="text-sm text-on-surface-variant mt-2 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-4 border-t border-outline-variant/45 flex items-center justify-between gap-3">
                        <div className="flex flex-col">
                          <span className="text-[11px] text-on-surface-variant">
                            {item.priceUnitLabel}
                          </span>
                          <span className="font-editorial text-xl font-semibold text-primary tabular-nums">
                            {item.priceLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectLook(item)}
                          className="editorial-btn-outline min-h-[40px] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
            <div className="mt-12 flex flex-col items-center">
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 3)}
                  className="editorial-btn-outline min-h-[48px] px-9 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{copy.gallery.loadMore}</span>
                </button>
              ) : filteredItems.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(6)}
                  className="min-h-[42px] px-6 py-2 border border-outline-variant/70 text-on-surface-variant hover:text-primary text-xs font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                >
                  {copy.gallery.showFewer}
                </button>
              ) : null}
            </div>
          </>
        )}
      </section>

      {/* Atmospheric Consultation CTA Strip */}
      <section className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <EditorialReveal>
          <div className="bg-[#002823] text-[#f8f5ec] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-[#d6ad45]/30 shadow-[0_24px_56px_-28px_rgba(0,22,18,0.55)]">
            <div className="lg:col-span-8">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-2.5">
                Personalised Studio Consultation
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-white leading-tight">
                Ready to plan your bridal or salon look?
              </h2>
              <p className="text-sm sm:text-base text-[#f8f5ec]/82 mt-2.5 max-w-xl leading-relaxed">
                Visit BE BLUSH at S.K. Road, Krishnapuram, Ambur to personalise your makeup finish,
                saree drape, and skin preparation schedule.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18, ease: LUXURY_EASE }}
                onClick={() => onOpenBooking('hd-bridal')}
                className="editorial-btn-outline-light min-h-[48px] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>{copy.nav.bookAppointment}</span>
              </motion.button>
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH%20Ambur,%20I%20loved%20the%20looks%20in%20your%20gallery%20and%20would%20like%20to%20consult%20with%20your%20stylist."
                target="_blank"
                rel="noreferrer"
                className="min-h-[46px] px-6 py-3 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Stylist</span>
              </a>
              <a
                href="tel:+918825438080"
                className="min-h-[46px] px-6 py-3 border border-white/25 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#d6ad45]" />
                <span>+91 88254 38080</span>
              </a>
            </div>
          </div>
        </EditorialReveal>
      </section>
    </div>
  );
};
