import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Search, X } from 'lucide-react';
import {
  EnrichedMenuServiceItem,
  ServiceCategory,
  ServiceCategoryId,
  WaxingVariantId,
  formatEstimatedDuration,
} from '../data/serviceMenuData';
import {
  buildCategoriesFromServices,
  usePublishedServicesCatalog,
} from '../lib/servicesCatalog';
import { LUXURY_EASE, LUXURY_SPRING } from './EditorialMotion';
import { BookingBagSheet } from './menu/BookingBagSheet';
import { calculateRequiredSlots } from '../lib/bookingService';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';

export interface SelectedMenuPayload {
  primaryServiceId: string;
  serviceIds?: string[];
  notesSummary: string;
  estimatedMinutes: number;
  selectedCount: number;
  estimatedTotalLabel: string;
  summaryTitle: string;
}

interface SalonRateCardProps {
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

type ActiveMenuTab = ServiceCategoryId | 'all';

const WAXING_TABS: Array<{ id: WaxingVariantId; label: string }> = [
  { id: 'hot', label: 'Hot' },
  { id: 'flavour', label: 'Flavour' },
  { id: 'rollon', label: 'Roll-On' },
];

const SHORT_TAB_LABEL: Record<ServiceCategoryId, string> = {
  threading: 'Threading',
  skincare: 'Skin & Wax',
  hair: 'Hair',
  makeup: 'Makeup',
  spa: 'Spa',
  handfoot: 'Hands & Feet',
  nailart: 'Nail Art',
  additional: 'Add-Ons',
};

const QUICK_ADDON_PRIORITY_IDS = [
  'th-eyebrow',
  'th-upperlips',
  'dt-feet',
  'hf-cutfile',
  'wx-hot-underarms',
  'ad-blastdry',
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Clean, distraction-free BE BLUSH Salon Menu Card.
 * One sticky category bar, clear service & price rows, zero extra taglines or nested sliders,
 * and smooth directional motion whenever switching between service types.
 */
export const SalonRateCard: React.FC<SalonRateCardProps> = ({ onBookSelectedServices }) => {
  const publishedServices = usePublishedServicesCatalog();
  const [activeTab, setActiveTab] = useState<ActiveMenuTab>('threading');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [waxingVariant, setWaxingVariant] = useState<WaxingVariantId>('hot');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  const { chromeVisible } = useScrollChromeVisibility();
  const listTopRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Partial<Record<ActiveMenuTab, HTMLButtonElement | null>>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const bookletChapters = useMemo(() => {
    const order: ServiceCategoryId[] = [
      'threading',
      'skincare',
      'hair',
      'spa',
      'handfoot',
      'additional',
      'makeup',
      'nailart',
    ];
    const cats = buildCategoriesFromServices(publishedServices);
    return order
      .map((id) => cats.find((c) => c.id === id))
      .filter((c): c is ServiceCategory => Boolean(c));
  }, [publishedServices]);

  const allTabOrder: ActiveMenuTab[] = useMemo(
    () => [...bookletChapters.map((c) => c.id), 'all'],
    [bookletChapters]
  );

  const enrichedById = useMemo(() => {
    const map = new Map<string, EnrichedMenuServiceItem>();
    for (const item of publishedServices) {
      map.set(item.id, item);
    }
    return map;
  }, [publishedServices]);

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return publishedServices.filter((item) => {
      const haystack = `${item.name} ${item.nameTa ?? ''} ${item.qualifier ?? ''} ${item.subgroupTitle} ${item.categoryLabel}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [isSearching, normalizedQuery, publishedServices]);

  const selectedItems = useMemo(
    () => publishedServices.filter((item) => selectedIds.includes(item.id)),
    [selectedIds, publishedServices]
  );

  const estimatedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price, 0),
    [selectedItems]
  );

  const totalMinutes = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.estimatedMinutes, 0),
    [selectedItems]
  );

  const hasOnwardsItem = useMemo(
    () => selectedItems.some((item) => item.isOnwards),
    [selectedItems]
  );

  const quickAddOns = useMemo(() => {
    return QUICK_ADDON_PRIORITY_IDS.filter((id) => !selectedIds.includes(id))
      .map((id) => enrichedById.get(id))
      .filter((x): x is EnrichedMenuServiceItem => x !== undefined)
      .slice(0, 3);
  }, [selectedIds, enrichedById]);

  useEffect(() => {
    const el = tabButtonRefs.current[activeTab];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab]);

  const handleSelectTab = (nextTab: ActiveMenuTab) => {
    if (nextTab === activeTab) return;
    const prevIdx = allTabOrder.indexOf(activeTab);
    const nextIdx = allTabOrder.indexOf(nextTab);
    setDirection(nextIdx >= prevIdx ? 1 : -1);
    setActiveTab(nextTab);

    // Smoothly return to top of menu list only if user scrolled down inside previous category
    requestAnimationFrame(() => {
      const el = listTopRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < 72) {
        window.scrollTo({
          top: Math.max(0, window.scrollY + rect.top - 78),
          behavior: 'smooth',
        });
      }
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const buildBookingPayload = (): SelectedMenuPayload => {
    const primaryServiceId = selectedItems[0]?.id || 'mk-hd';
    const serviceIds = selectedItems.map((item) => item.id);
    const listText = selectedItems
      .map((item) =>
        item.qualifier
          ? `${item.name} (${item.qualifier}) - ${item.priceDisplay}`
          : `${item.name} - ${item.priceDisplay}`
      )
      .join(', ');
    const safeMinutes = Math.max(15, totalMinutes);
    const requiredSlots = calculateRequiredSlots(safeMinutes);
    const prefix = `Selected Services (${selectedItems.length}, ${formatEstimatedDuration(
      safeMinutes
    )}, ${requiredSlots} ${requiredSlots === 1 ? 'slot' : 'slots'}): `;
    const notesSummary = `${prefix}${listText}`.slice(0, 275);
    const summaryTitle = (
      selectedItems.length === 1
        ? selectedItems[0].name
        : `${selectedItems[0]?.name || 'Salon Services'} + ${selectedItems.length - 1} more`
    ).slice(0, 78);
    const estimatedTotalLabel = `${formatInr(estimatedTotal)}${
      hasOnwardsItem ? ' onwards' : ''
    }`.slice(0, 32);

    return {
      primaryServiceId,
      serviceIds,
      notesSummary,
      estimatedMinutes: safeMinutes,
      selectedCount: selectedItems.length,
      estimatedTotalLabel,
      summaryTitle,
    };
  };

  const whatsappMessage = useMemo(() => {
    if (selectedItems.length === 0) return '';
    const requiredSlots = calculateRequiredSlots(totalMinutes);
    const lines = selectedItems.map(
      (item) =>
        `• ${item.name}${item.qualifier ? ` (${item.qualifier})` : ''} — ${item.priceDisplay}`
    );
    return (
      `Hello BE BLUSH Ambur! I would like to book these salon services:\n\n` +
      `${lines.join('\n')}\n\n` +
      `Estimated Total: ${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''}\n` +
      `Est. Time: ${formatEstimatedDuration(totalMinutes)} (${requiredSlots} ${
        requiredSlots === 1 ? 'slot' : 'slots'
      })\n` +
      `Please confirm available time slots.`
    );
  }, [selectedItems, estimatedTotal, hasOnwardsItem, totalMinutes]);

  const activeCategory: ServiceCategory | null =
    activeTab === 'all'
      ? null
      : bookletChapters.find((c) => c.id === activeTab) ?? bookletChapters[0] ?? null;

  const renderServiceRow = (item: EnrichedMenuServiceItem, idx: number, showCategory?: string) => {
    const isSelected = selectedIds.includes(item.id);
    const metaParts = [
      item.qualifier,
      `${item.estimatedMinutes} min`,
      showCategory,
    ].filter(Boolean);

    return (
      <motion.div
        key={item.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.24,
          delay: Math.min(idx * 0.022, 0.22),
          ease: LUXURY_EASE,
        }}
        whileTap={{ scale: 0.992 }}
        onClick={() => toggleSelect(item.id)}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleSelect(item.id);
          }
        }}
        className={`group flex items-center justify-between gap-3 sm:gap-4 min-h-[60px] py-3 sm:py-3.5 px-4 sm:px-6 transition-colors duration-150 cursor-pointer select-none ${
          isSelected ? 'bg-[#f7eccd]/55' : 'hover:bg-[#faf7f4] active:bg-[#f7eccd]/35'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5">
            <span className="font-editorial text-[1.06rem] sm:text-[1.2rem] font-semibold text-on-surface group-hover:text-[#003b35] transition-colors leading-snug">
              {item.name}
            </span>
            <span aria-hidden="true" className="hidden sm:block editorial-dotted-leader" />
          </div>
          {metaParts.length > 0 && (
            <span className="block text-[11px] sm:text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {metaParts.join(' · ')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[15px] sm:text-[17px] font-semibold text-[#003b35] tabular-nums whitespace-nowrap">
            {item.priceDisplay}
          </span>

          <motion.span
            key={isSelected ? 'checked' : 'plus'}
            initial={{ scale: 0.82 }}
            animate={{ scale: 1 }}
            transition={LUXURY_SPRING}
            aria-label={isSelected ? `Remove ${item.name}` : `Add ${item.name}`}
            className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center border transition-colors shrink-0 ${
              isSelected
                ? 'bg-[#002823] text-[#e6c770] border-[#002823]'
                : 'bg-white group-hover:bg-[#003b35] text-[#003b35] group-hover:text-white border-outline-variant/75 group-hover:border-[#003b35]'
            }`}
          >
            {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </motion.span>
        </div>
      </motion.div>
    );
  };

  const renderCategoryContent = (category: ServiceCategory, showTopHeader: boolean) => {
    const showSubgroupTitle = category.subgroups.length > 1;
    let runningIdx = 0;

    return (
      <div key={category.id} className="bg-white border border-outline-variant/50 overflow-hidden">
        {showTopHeader && (
          <div className="px-4 sm:px-6 py-4 bg-[#002823] text-white flex items-baseline justify-between gap-3">
            <h3 className="font-editorial text-xl sm:text-2xl font-medium text-white leading-snug">
              {category.shortLabel}
            </h3>
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#e6c770] font-semibold tabular-nums shrink-0">
              {category.subgroups.reduce((acc, g) => acc + g.items.length, 0)} services
            </span>
          </div>
        )}

        <div className="divide-y divide-outline-variant/40">
          {category.subgroups.map((subgroup) => {
            const rawItems = subgroup.isWaxingGroup
              ? subgroup.items.filter((item) => item.waxingVariant === waxingVariant)
              : subgroup.items;

            const itemsToShow = rawItems
              .map((i) => enrichedById.get(i.id))
              .filter((x): x is EnrichedMenuServiceItem => x !== undefined);

            return (
              <div key={subgroup.id}>
                {(showSubgroupTitle || subgroup.isWaxingGroup) && (
                  <div className="px-4 sm:px-6 py-3 porcelain-canvas border-b border-outline-variant/35 flex flex-wrap items-center justify-between gap-2.5">
                    <h4 className="text-xs sm:text-[13px] uppercase tracking-[0.16em] font-semibold text-[#003b35]">
                      {subgroup.title}
                    </h4>

                    {subgroup.isWaxingGroup && (
                      <div
                        className="inline-flex p-0.5 bg-white border border-outline-variant/65"
                        role="tablist"
                        aria-label="Waxing type"
                      >
                        {WAXING_TABS.map((tab) => {
                          const active = waxingVariant === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setWaxingVariant(tab.id)}
                              className={`relative min-h-[34px] px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                active ? 'text-white' : 'text-on-surface-variant hover:text-[#003b35]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId={`wax-tab-${category.id}`}
                                  transition={LUXURY_SPRING}
                                  className="absolute inset-0 bg-[#003b35]"
                                />
                              )}
                              <span className="relative z-10">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className="divide-y divide-outline-variant/25 bg-white">
                  {itemsToShow.map((item) => {
                    const row = renderServiceRow(item, runningIdx);
                    runningIdx += 1;
                    return row;
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Compact Single Search Input */}
      <div className="relative max-w-xl w-full">
        <Search
          className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search services (Eyebrow, Facial, Waxing, Keratin...)"
          aria-label="Search salon services"
          className="w-full min-h-[46px] pl-11 pr-10 py-2.5 bg-white border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-[#003b35] transition-colors"
        />
        {isSearching && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="w-10 h-10 flex items-center justify-center text-on-surface-variant hover:text-on-surface absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scroll Anchor */}
      <div ref={listTopRef} className="scroll-mt-20" />

      {/* Mobile & Tablet: ONE Single Sticky Service-Type Bar (No Duplicate Sliders) */}
      {!isSearching && (
        <div
          className={`lg:hidden sticky z-30 -mx-4 sm:-mx-8 px-4 sm:px-8 py-2.5 bg-[#FAF7F4]/95 backdrop-blur-md border-y border-outline-variant/45 transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            chromeVisible ? 'top-16 md:top-20' : 'top-0'
          }`}
        >
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Service categories"
          >
            {bookletChapters.map((chapter) => {
              const active = activeTab === chapter.id;
              const selectedInCat = chapter.subgroups.reduce(
                (sum, g) => sum + g.items.filter((i) => selectedIds.includes(i.id)).length,
                0
              );
              return (
                <button
                  key={chapter.id}
                  ref={(el) => {
                    tabButtonRefs.current[chapter.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTab(chapter.id)}
                  className={`relative min-h-[40px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                    active
                      ? 'text-white border-[#002823]'
                      : 'bg-white text-on-surface-variant border-outline-variant/55'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-clean-category-tab"
                      transition={LUXURY_SPRING}
                      className="absolute inset-0 bg-[#002823]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{SHORT_TAB_LABEL[chapter.id]}</span>
                    {selectedInCat > 0 && (
                      <span className="text-[11px] font-bold text-[#e6c770] tabular-nums">
                        {selectedInCat}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

            <button
              ref={(el) => {
                tabButtonRefs.current.all = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              onClick={() => handleSelectTab('all')}
              className={`relative min-h-[40px] px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                activeTab === 'all'
                  ? 'text-white border-[#002823]'
                  : 'bg-white text-on-surface-variant border-outline-variant/55'
              }`}
            >
              {activeTab === 'all' && (
                <motion.span
                  layoutId="mobile-clean-category-tab"
                  transition={LUXURY_SPRING}
                  className="absolute inset-0 bg-[#002823]"
                />
              )}
              <span className="relative z-10 tabular-nums">All ({publishedServices.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT: SEARCH OR CLEAN 2-COLUMN DESKTOP / SINGLE-FLOW MOBILE MENU */}
      {isSearching ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: LUXURY_EASE }}
          className="bg-white border border-outline-variant/50 overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-3.5 porcelain-canvas border-b border-outline-variant/40 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#003b35] tabular-nums">
              {searchResults.length} matching {searchResults.length === 1 ? 'service' : 'services'}
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-semibold text-on-surface-variant hover:text-[#003b35] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-editorial text-xl text-on-surface mb-1">No matching service</p>
              <p className="text-xs text-on-surface-variant">
                Try Eyebrow, Facial, Waxing, Keratin, or Pedicure.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/25">
              {searchResults.map((item, idx) =>
                renderServiceRow(item, idx, item.categoryLabel)
              )}
            </div>
          )}
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Desktop Clean Sticky Category Rail */}
          <aside
            aria-label="Salon service categories"
            className={`hidden lg:block lg:col-span-3 bg-[#002823] text-[#f8f5ec] border border-[#d6ad45]/30 overflow-hidden sticky transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              chromeVisible ? 'top-24' : 'top-4'
            }`}
          >
            <nav className="p-2 divide-y divide-white/8">
              {bookletChapters.map((chapter) => {
                const active = activeTab === chapter.id;
                const count = chapter.subgroups.reduce((sum, g) => sum + g.items.length, 0);
                const selectedInCat = chapter.subgroups.reduce(
                  (sum, g) => sum + g.items.filter((i) => selectedIds.includes(i.id)).length,
                  0
                );
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => handleSelectTab(chapter.id)}
                    className="relative w-full text-left px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-white/[0.04]"
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-clean-category-tab"
                        transition={LUXURY_SPRING}
                        className="absolute inset-0 bg-[#003b35] border border-[#d6ad45]/50"
                      />
                    )}
                    <span
                      className={`relative z-10 text-sm font-medium truncate ${
                        active ? 'text-[#e6c770] font-semibold' : 'text-[#f8f5ec]'
                      }`}
                    >
                      {chapter.shortLabel}
                    </span>
                    <span className="relative z-10 text-xs tabular-nums shrink-0 flex items-center gap-2">
                      {selectedInCat > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 bg-[#d6ad45] text-[#002823] text-[11px] font-bold inline-flex items-center justify-center">
                          {selectedInCat}
                        </span>
                      )}
                      <span className="text-[#b7c7b5]">{count}</span>
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleSelectTab('all')}
                className="relative w-full text-left px-4 py-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-white/[0.04]"
              >
                {activeTab === 'all' && (
                  <motion.span
                    layoutId="desktop-clean-category-tab"
                    transition={LUXURY_SPRING}
                    className="absolute inset-0 bg-[#003b35] border border-[#d6ad45]/50"
                  />
                )}
                <span
                  className={`relative z-10 text-sm font-medium ${
                    activeTab === 'all' ? 'text-[#e6c770] font-semibold' : 'text-[#f8f5ec]'
                  }`}
                >
                  All Services
                </span>
                <span className="relative z-10 text-xs text-[#b7c7b5] tabular-nums">
                  {publishedServices.length}
                </span>
              </button>
            </nav>
          </aside>

          {/* Animated Service & Price Showcase */}
          <div className="lg:col-span-9">
            <AnimatePresence mode="wait" custom={direction}>
              {activeTab === 'all' ? (
                <motion.div
                  key="all-services"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  className="space-y-6"
                >
                  {bookletChapters.map((chapter) => renderCategoryContent(chapter, true))}
                </motion.div>
              ) : activeCategory ? (
                <motion.div
                  key={activeCategory.id}
                  custom={direction}
                  initial={{ opacity: 0, x: direction > 0 ? 18 : -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction > 0 ? -14 : 14 }}
                  transition={{ duration: 0.26, ease: LUXURY_EASE }}
                >
                  {renderCategoryContent(activeCategory, true)}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Floating Booking Bag Dock (Only appears when user adds 1+ services) */}
      <BookingBagSheet
        selectedItems={selectedItems}
        quickAddOns={quickAddOns}
        estimatedTotal={estimatedTotal}
        totalMinutes={totalMinutes}
        hasOnwardsItem={hasOnwardsItem}
        whatsappMessage={whatsappMessage}
        bagOpen={bagOpen}
        onSetBagOpen={setBagOpen}
        onToggleItem={toggleSelect}
        onClearAll={() => setSelectedIds([])}
        onProceedBooking={() => onBookSelectedServices(buildBookingPayload())}
      />
    </div>
  );
};
