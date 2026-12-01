import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpDown,
  Sparkles,
  Star,
  MapPin,
  Heart,
  ArrowRight,
  RotateCw,
  Phone,
  Calendar,
  Wand2,
} from 'lucide-react';
import { GALLERY_ITEMS, GalleryCategory, GalleryLook } from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';

type SortMode = 'featured' | 'rating' | 'price-asc' | 'price-desc';

interface GalleryHubProps {
  savedLookIds: string[];
  onToggleSave: (id: string) => void;
  onSelectLook: (look: GalleryLook) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

const FILTER_OPTIONS: { id: GalleryCategory | 'saved'; label: string }[] = [
  { id: 'all', label: 'All Styles' },
  { id: 'bridal', label: 'Bridal Makeup' },
  { id: 'reception', label: 'Reception Looks' },
  { id: 'academy', label: 'Academy Work' },
  { id: 'skinhair', label: 'Skin & Hair' },
];

const SORT_LABELS: Record<SortMode, string> = {
  featured: 'Featured Curated',
  rating: 'Highest Rated',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
};

export const GalleryHub: React.FC<GalleryHubProps> = ({
  savedLookIds,
  onToggleSave,
  onSelectLook,
  onOpenBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<GalleryCategory | 'saved'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [visibleLimit, setVisibleLimit] = useState(6);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = GALLERY_ITEMS.filter((item) => {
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
        item.kicker.toLowerCase().includes(query) ||
        item.finishBadge.toLowerCase().includes(query) ||
        item.location.toLowerCase().includes(query);

      return matchesFilter && matchesQuery;
    });

    if (sortMode === 'rating') {
      return [...filtered].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    if (sortMode === 'price-asc') {
      return [...filtered].sort((a, b) => a.priceNumeric - b.priceNumeric);
    }
    if (sortMode === 'price-desc') {
      return [...filtered].sort((a, b) => b.priceNumeric - a.priceNumeric);
    }
    return filtered;
  }, [activeFilter, savedLookIds, searchQuery, sortMode]);

  const displayedItems = filteredItems.slice(0, visibleLimit);
  const hasMore = displayedItems.length < filteredItems.length;
  const progressPercent =
    filteredItems.length > 0
      ? Math.min(100, Math.round((displayedItems.length / filteredItems.length) * 100))
      : 0;

  const activeCategoryLabel =
    activeFilter === 'saved'
      ? `Saved Looks (${savedLookIds.length})`
      : FILTER_OPTIONS.find((opt) => opt.id === activeFilter)?.label ?? 'All Categories';

  const handleReset = () => {
    setSearchQuery('');
    setActiveFilter('all');
    setSortMode('featured');
    setVisibleLimit(6);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Curated Editorial Overview */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pt-6 md:pt-10 pb-4">
        {/* Desktop Editorial Header */}
        <div className="hidden md:flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="flex flex-col max-w-2xl">
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
              <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold">
                Couture Portfolio &amp; Academy Archives
              </span>
            </div>
            <h1 className="font-serif-display text-[clamp(2.25rem,3.6vw,3.25rem)] leading-tight font-semibold text-on-surface tracking-tight text-balance">
              The Artistry Gallery
            </h1>
            <p className="text-base text-on-surface-variant mt-2 leading-relaxed">
              Explore bespoke bridal transformations, contemporary reception hairstyles, clinical
              skin revivals, and certified masterclass showcases created at BE BLUSH Ambur.
            </p>
          </div>

          <div className="flex items-center gap-5 bg-surface-container-low border border-outline-variant/30 px-5 py-3 rounded-full shrink-0 tabular-nums">
            <span className="text-xs font-semibold text-on-surface">1,240+ Brides Styled</span>
            <span className="text-outline-variant" aria-hidden="true">
              ·
            </span>
            <span className="text-xs font-semibold text-secondary">380+ Certified Artists</span>
          </div>
        </div>

        {/* Search Bar & Categorization Command Center */}
        <div className="w-full bg-surface-container-lowest p-2.5 md:p-3 rounded-2xl border border-outline-variant/35 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="relative flex-1 flex items-center bg-surface-container-low rounded-xl px-4 py-2 focus-within:bg-surface-container transition-colors">
            <Search className="w-4 h-4 text-on-surface-variant mr-2.5 shrink-0" />
            <label className="sr-only" htmlFor="gallery-search-input">
              Search makeup looks, courses, or styles
            </label>
            <input
              ref={searchInputRef}
              id="gallery-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search makeup looks, courses, or styles..."
              className="w-full bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none py-1"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block text-[11px] text-on-surface-variant/75 px-2 py-0.5 rounded bg-surface-container-high font-mono">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Category Dropdown & Sort Controls */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:flex-initial">
              <button
                type="button"
                onClick={() => {
                  setCategoryMenuOpen((prev) => !prev);
                  setSortMenuOpen(false);
                }}
                aria-expanded={categoryMenuOpen}
                className="w-full md:w-auto flex items-center justify-between gap-4 bg-surface-container-low hover:bg-surface-container px-4 py-2.5 rounded-xl transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-on-surface whitespace-nowrap">
                  <SlidersHorizontal className="w-4 h-4 text-primary" />
                  <span>{activeCategoryLabel}</span>
                </span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" />
              </button>

              {categoryMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 py-1.5 z-30">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setActiveFilter(opt.id);
                        setCategoryMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium flex items-center justify-between hover:bg-surface-container-low cursor-pointer ${
                        activeFilter === opt.id ? 'text-primary font-semibold' : 'text-on-surface'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {activeFilter === opt.id && (
                        <span className="text-[11px] text-primary">Active</span>
                      )}
                    </button>
                  ))}
                  <div className="my-1 border-t border-outline-variant/25" />
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter('saved');
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-medium flex items-center justify-between hover:bg-surface-container-low cursor-pointer ${
                      activeFilter === 'saved' ? 'text-primary font-semibold' : 'text-on-surface'
                    }`}
                  >
                    <span>Saved Looks</span>
                    <span className="text-[11px] tabular-nums text-on-surface-variant">
                      {savedLookIds.length}
                    </span>
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSortMenuOpen((prev) => !prev);
                  setCategoryMenuOpen(false);
                }}
                aria-label="Sort gallery looks"
                aria-expanded={sortMenuOpen}
                className="px-3.5 py-2.5 bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface rounded-xl transition-colors inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <ArrowUpDown className="w-4 h-4 text-primary" />
                <span className="hidden sm:inline">{SORT_LABELS[sortMode]}</span>
              </button>

              {sortMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 py-1.5 z-30">
                  {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setSortMode(mode);
                        setSortMenuOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-surface-container-low cursor-pointer ${
                        sortMode === mode ? 'text-primary font-semibold' : 'text-on-surface'
                      }`}
                    >
                      {SORT_LABELS[mode]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Selected Filter Context */}
        <div className="md:hidden flex items-center justify-between pt-3 px-1 text-xs text-on-surface-variant">
          <span className="uppercase tracking-wider text-outline font-medium">Selected Filter</span>
          <span className="font-semibold text-primary inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ambur Bridal &amp; Academy Works</span>
          </span>
        </div>

        {/* Horizontal Filter Chips Row */}
        <div className="flex items-center gap-2 overflow-x-auto py-4 no-scrollbar">
          {FILTER_OPTIONS.map((opt) => {
            const isActive = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
              >
                {opt.id === 'all' && <Sparkles className="w-3.5 h-3.5" />}
                <span>{opt.label}</span>
              </button>
            );
          })}

          {savedLookIds.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveFilter('saved')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums ${
                activeFilter === 'saved'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Saved ({savedLookIds.length})</span>
            </button>
          )}
        </div>
      </section>

      {/* Curated Lookbook Grid */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pb-16">
        {displayedItems.length === 0 ? (
          <div className="py-16 px-6 flex flex-col items-center justify-center text-center bg-surface-container-low rounded-2xl border border-outline-variant/30">
            <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center text-primary mb-3">
              <Wand2 className="w-6 h-6" />
            </div>
            <h2 className="font-serif-display text-xl font-semibold text-on-surface">
              No looks found
            </h2>
            <p className="text-sm text-on-surface-variant max-w-sm mt-1.5">
              Try searching for bridal, reception, airbrush, or reset filters to explore our full
              gallery archive.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedItems.map((item) => {
                const isSaved = savedLookIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/30 hover:shadow-lg transition-all duration-200"
                  >
                    {/* Media Container */}
                    <div
                      onClick={() => onSelectLook(item)}
                      className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container-high cursor-pointer"
                    >
                      {item.customVisual === 'eye-artistry' ? (
                        <EyeArtistryVisual className="group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <ResilientImage
                          src={item.image || ''}
                          alt={item.imageAlt}
                          fallbackTitle={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-on-surface/75 via-on-surface/10 to-black/15 pointer-events-none" />

                      {/* Single subtle top-left category label + Save heart button */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm text-xs font-semibold text-primary">
                          {item.categoryLabel}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSave(item.id);
                          }}
                          aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                          className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isSaved ? 'fill-primary text-primary' : 'text-on-surface-variant'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Bottom overlay clean metadata */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-surface tabular-nums">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[160px]">{item.location}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                          <span>{item.rating.toFixed(1)}</span>
                          <span className="opacity-80">({item.reviewCount})</span>
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-secondary font-semibold mb-1.5">
                          <span>{item.kicker}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-on-surface-variant font-medium">
                            {item.finishBadge}
                          </span>
                        </div>

                        <h2
                          onClick={() => onSelectLook(item)}
                          className="font-serif-display text-lg font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-1 cursor-pointer"
                        >
                          {item.title}
                        </h2>

                        <p className="text-sm text-on-surface-variant mt-1.5 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-outline-variant/25 flex items-center justify-between gap-3">
                        <div className="flex flex-col">
                          <span className="text-[11px] text-on-surface-variant">
                            {item.priceUnitLabel}
                          </span>
                          <span className="font-serif-display text-lg font-bold text-primary tabular-nums">
                            {item.priceLabel}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectLook(item)}
                          className="px-4 py-2 rounded-full bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination / Load More Strip */}
            <div className="mt-12 flex flex-col items-center justify-center text-center">
              <p className="text-sm text-on-surface-variant mb-3 tabular-nums">
                Showing <span className="font-bold text-on-surface">{displayedItems.length}</span>{' '}
                of <span className="font-bold text-on-surface">{filteredItems.length}</span> curated
                looks &amp; training modules
              </p>

              <div className="w-60 h-1.5 bg-surface-container-high rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {hasMore ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 3)}
                  className="px-7 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-highest text-primary text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Load More Looks</span>
                </button>
              ) : filteredItems.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setVisibleLimit(6)}
                  className="px-6 py-2 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface text-xs font-semibold transition-colors cursor-pointer"
                >
                  Show Fewer Looks
                </button>
              ) : null}
            </div>
          </>
        )}
      </section>

      {/* Bespoke Bridal & Academic Consultation Banner */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 pb-16">
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-2xl p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 flex flex-col">
            <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold mb-1.5">
              Private Appointments
            </span>
            <h2 className="font-serif-display text-2xl md:text-3xl font-semibold text-on-surface">
              Love a look in our portfolio?
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-xl leading-relaxed">
              Book a 1-on-1 personalized look consultation at our S.K. Road studio in Krishnapuram,
              Ambur. We customize drape, makeup palette, and jewellery to your wedding theme.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 justify-end">
            <button
              type="button"
              data-path="book-appointment"
              onClick={() => onOpenBooking('hd-bridal')}
              className="px-6 py-3 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-full shadow-sm transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Schedule Bridal Trial</span>
            </button>
            <a
              href="tel:+918825438080"
              className="px-6 py-3 bg-surface-container-highest hover:bg-surface-container text-on-surface text-sm font-semibold rounded-full transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap tabular-nums"
            >
              <Phone className="w-4 h-4 text-primary" />
              <span>+91 88254 38080</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
