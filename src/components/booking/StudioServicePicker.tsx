import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_MENU_SERVICES,
  BOOKLET_CHAPTERS,
  EnrichedMenuServiceItem,
  ServiceCategoryId,
} from '../../data/serviceMenuData';
import { formatDurationCompact } from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import type { PortalLanguage } from '../../onboarding/types';

interface StudioServicePickerProps {
  lang: PortalLanguage;
  selectedIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearAll: () => void;
  onOpenFullMenuPage?: () => void;
}

const SHORT_CATEGORY_LABELS: Record<ServiceCategoryId, { en: string; ta: string }> = {
  threading: { en: 'Threading', ta: 'த்ரெட்டிங்' },
  skincare: { en: 'Skin & Wax', ta: 'சருமம் & வாக்ஸ்' },
  hair: { en: 'Hair & Keratin', ta: 'கூந்தல்' },
  spa: { en: 'Spa Therapy', ta: 'ஸ்பா' },
  handfoot: { en: 'Hands & Feet', ta: 'மணிக்யூர்' },
  additional: { en: 'Blow Dry & Care', ta: 'ப்ளோ ட்ரை' },
  makeup: { en: 'Party & Draping', ta: 'மேக்கப் & சேலை' },
  nailart: { en: 'Nail Art', ta: 'நெயில் ஆர்ட்' },
};

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const StudioServicePicker: React.FC<StudioServicePickerProps> = ({
  lang,
  selectedIds,
  onToggleService,
  onClearAll,
  onOpenFullMenuPage,
}) => {
  const [activeCategoryId, setActiveCategoryId] = useState<ServiceCategoryId | null>(null);
  const [showAllBrowser, setShowAllBrowser] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const enrichedById = useMemo(() => {
    const map = new Map<string, EnrichedMenuServiceItem>();
    for (const item of ALL_MENU_SERVICES) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const selectedItems = useMemo(
    () =>
      selectedIds
        .map((id) => enrichedById.get(id))
        .filter((item): item is EnrichedMenuServiceItem => Boolean(item)),
    [selectedIds, enrichedById]
  );

  const selectedCountByCategory = useMemo(() => {
    const counts: Partial<Record<ServiceCategoryId, number>> = {};
    for (const item of selectedItems) {
      counts[item.categoryId] = (counts[item.categoryId] ?? 0) + 1;
    }
    return counts;
  }, [selectedItems]);

  const totals = useMemo(() => {
    let price = 0;
    let minutes = 0;
    let hasOnwards = false;
    for (const item of selectedItems) {
      price += item.price;
      minutes += item.estimatedMinutes;
      if (item.isOnwards) hasOnwards = true;
    }
    return { price, minutes, hasOnwards };
  }, [selectedItems]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleItems = useMemo(() => {
    if (normalizedQuery) {
      return ALL_MENU_SERVICES.filter((item) => {
        const hay = `${item.name} ${item.qualifier ?? ''} ${item.subgroupTitle} ${item.categoryLabel}`.toLowerCase();
        return hay.includes(normalizedQuery);
      });
    }
    if (activeCategoryId) {
      return ALL_MENU_SERVICES.filter((item) => item.categoryId === activeCategoryId);
    }
    if (showAllBrowser) {
      return ALL_MENU_SERVICES;
    }
    return [];
  }, [normalizedQuery, activeCategoryId, showAllBrowser]);

  const isDrawerOpen = showAllBrowser || activeCategoryId !== null;

  const handleCategoryClick = (catId: ServiceCategoryId) => {
    setSearchQuery('');
    if (activeCategoryId === catId) {
      // Tap active category again to collapse cleanly
      setActiveCategoryId(null);
      setShowAllBrowser(false);
    } else {
      setActiveCategoryId(catId);
    }
  };

  const handleToggleAllServices = () => {
    if (showAllBrowser && activeCategoryId === null) {
      setShowAllBrowser(false);
      setSearchQuery('');
    } else {
      setActiveCategoryId(null);
      setShowAllBrowser(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Header + View All Services Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <span className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-[#003b35]">
            {lang === 'ta' ? 'சேவை வகைகள்' : 'Studio Categories'}
          </span>
          <span className="block text-xs text-on-surface-variant mt-0.5">
            {lang === 'ta'
              ? 'தேர்ந்தெடுக்க தட்டவும் · நீக்க மீண்டும் தட்டவும்'
              : 'Tap any service to select · Tap again to unselect'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAllServices}
            aria-expanded={showAllBrowser && activeCategoryId === null}
            className={`min-h-[40px] px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
              showAllBrowser && activeCategoryId === null
                ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45]'
                : 'bg-[#003b35] hover:bg-[#002823] text-[#f8f5ec] border-[#003b35]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#e6c770] shrink-0" />
            <span>
              {showAllBrowser && activeCategoryId === null
                ? lang === 'ta'
                  ? 'பட்டியலை மூடு'
                  : 'Hide All Services'
                : lang === 'ta'
                ? 'அனைத்து சேவைகள் (115+)'
                : 'View All Services'}
            </span>
            {showAllBrowser && activeCategoryId === null ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>

          {onOpenFullMenuPage && (
            <button
              type="button"
              onClick={onOpenFullMenuPage}
              className="min-h-[40px] px-3 py-2 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#003b35] hover:text-[#8c6b1c] border border-outline-variant/60 hover:border-[#d6ad45] bg-[#FAF7F4] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'ta' ? 'முழு மெனு →' : 'Menu Page →'}
            </button>
          )}
        </div>
      </div>

      {/* Clean 8-Category Interactive Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {BOOKLET_CHAPTERS.map((chapter) => {
          const isOpen = activeCategoryId === chapter.id;
          const pickedCount = selectedCountByCategory[chapter.id] ?? 0;
          const label = SHORT_CATEGORY_LABELS[chapter.id]?.[lang] ?? chapter.shortLabel;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => handleCategoryClick(chapter.id)}
              aria-pressed={isOpen}
              className={`min-h-[44px] px-3 py-2.5 border text-left transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                isOpen
                  ? 'bg-[#002823] text-white border-[#d6ad45]'
                  : pickedCount > 0
                  ? 'bg-[#fbf6e9] text-[#002823] border-[#d6ad45]/80 hover:border-[#003b35]'
                  : 'bg-[#FAF7F4] hover:bg-white text-on-surface border-outline-variant/55 hover:border-[#003b35]/60'
              }`}
            >
              <span className="text-xs font-semibold truncate">{label}</span>
              <span className="flex items-center gap-1 shrink-0">
                {pickedCount > 0 && (
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      isOpen ? 'text-[#e6c770]' : 'text-[#8c6b1c]'
                    }`}
                  >
                    ({pickedCount})
                  </span>
                )}
                {isOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#e6c770]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 opacity-55" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Inline Services List (Category or Full Searchable Catalog) */}
      <AnimatePresence initial={false}>
        {isDrawerOpen && (
          <motion.div
            key={activeCategoryId ?? 'all-services'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: LUXURY_EASE }}
            className="border border-outline-variant/60 bg-[#FAF7F4] overflow-hidden"
          >
            {/* Search & Close Bar inside Drawer */}
            <div className="px-3.5 py-2.5 bg-white border-b border-outline-variant/45 flex items-center gap-2">
              <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeCategoryId
                    ? `Search in ${
                        SHORT_CATEGORY_LABELS[activeCategoryId]?.[lang] ?? 'category'
                      } or all services...`
                    : 'Search facial, keratin, waxing, eyebrow, spa...'
                }
                className="w-full bg-transparent text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none py-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveCategoryId(null);
                  setShowAllBrowser(false);
                  setSearchQuery('');
                }}
                className="text-[11px] uppercase tracking-[0.12em] font-semibold text-on-surface-variant hover:text-[#003b35] px-2 py-1 cursor-pointer shrink-0"
              >
                Done
              </button>
            </div>

            {/* Scrollable Clean Service Rows */}
            <div className="max-h-[320px] overflow-y-auto divide-y divide-outline-variant/35">
              {visibleItems.length === 0 ? (
                <p className="p-5 text-center text-xs text-on-surface-variant">
                  No matching services found. Try another keyword or tap a category above.
                </p>
              ) : (
                visibleItems.map((item) => {
                  const isSelected = selectedSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggleService(item.id)}
                      aria-pressed={isSelected}
                      className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#002823] text-white'
                          : 'bg-[#FAF7F4] hover:bg-white text-on-surface'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#d6ad45] border-[#d6ad45] text-[#002823]'
                              : 'bg-white border-outline-variant/75 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-medium leading-snug truncate">
                            {item.name}
                          </span>
                          <span
                            className={`block text-[11px] mt-0.5 truncate tabular-nums ${
                              isSelected ? 'text-[#f8f5ec]/75' : 'text-on-surface-variant'
                            }`}
                          >
                            {item.qualifier ? `${item.qualifier} · ` : ''}
                            ~{formatDurationCompact(item.estimatedMinutes)}
                            {isSelected ? ' · Tap again to unselect' : ''}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${
                          isSelected ? 'text-[#e6c770]' : 'text-[#003b35]'
                        }`}
                      >
                        {item.priceDisplay}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Services Bar (Tap any item to unselect cleanly) */}
      {selectedItems.length > 0 ? (
        <div className="p-3.5 bg-[#fbf6e9] border border-[#d6ad45]/70 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#002823] tabular-nums">
              <Sparkles className="w-3.5 h-3.5 text-[#8c6b1c]" />
              <span>
                {selectedItems.length}{' '}
                {selectedItems.length === 1 ? 'Service Selected' : 'Services Selected'} ·{' '}
                {formatInr(totals.price)}
                {totals.hasOnwards ? '+' : ''}
              </span>
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#8c6b1c] hover:text-[#002823] cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleService(item.id)}
                title="Tap to unselect"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#002823] hover:bg-[#003b35] text-white text-xs border border-[#d6ad45]/60 transition-colors cursor-pointer"
              >
                <span className="max-w-[200px] truncate">{item.name}</span>
                <span className="text-[#e6c770] tabular-nums">{item.priceDisplay}</span>
                <X className="w-3.5 h-3.5 text-[#f8f5ec]/75 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="px-3.5 py-3 bg-[#FAF7F4] border border-dashed border-outline-variant/70 text-xs text-on-surface-variant">
          {lang === 'ta'
            ? 'மேலே உள்ள சேவை வகையை அல்லது "அனைத்து சேவைகள்" பொத்தானை அழுத்தி சேவையைத் தேர்ந்தெடுக்கவும்.'
            : 'No service selected yet — tap any category above or click View All Services to choose.'}
        </div>
      )}
    </div>
  );
};
