import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  X,
  Plus,
  Check,
  BookOpen,
  Sparkles,
  IndianRupee,
  Layers,
  Star,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import {
  ALL_MENU_SERVICES,
  BOOKLET_CHAPTERS,
  EnrichedMenuServiceItem,
  ServiceCategoryId,
  WaxingVariantId,
  formatEstimatedDuration,
} from '../data/serviceMenuData';
import { ResilientImage } from './ResilientImage';
import { LUXURY_EASE, LUXURY_SPRING } from './EditorialMotion';
import { BookingBagSheet } from './menu/BookingBagSheet';
import { DiscoveryMode, SmartDiscoveryViews } from './menu/SmartDiscoveryViews';
import { calculateRequiredSlots } from '../lib/bookingService';

export interface SelectedMenuPayload {
  primaryServiceId: string;
  notesSummary: string;
  estimatedMinutes: number;
  selectedCount: number;
  estimatedTotalLabel: string;
  summaryTitle: string;
}

interface SalonRateCardProps {
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

const WAXING_TABS: Array<{ id: WaxingVariantId; label: string }> = [
  { id: 'hot', label: 'Hot Wax' },
  { id: 'flavour', label: 'Flavour Wax' },
  { id: 'rollon', label: 'Roll-On Wax' },
];

const DISCOVERY_TABS: Array<{
  id: DiscoveryMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'booklet', label: 'Booklet Chapters', icon: BookOpen },
  { id: 'regulars', label: 'Everyday Regulars', icon: Star },
  { id: 'under500', label: 'Under ₹500', icon: IndianRupee },
  { id: 'effective', label: 'Effective Glow', icon: Sparkles },
  { id: 'combos', label: 'Quick Combos', icon: Layers },
];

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

export const SalonRateCard: React.FC<SalonRateCardProps> = ({ onBookSelectedServices }) => {
  const [viewMode, setViewMode] = useState<DiscoveryMode>('booklet');
  const [activeCategoryId, setActiveCategoryId] = useState<ServiceCategoryId>('threading');
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  const [waxingVariant, setWaxingVariant] = useState<WaxingVariantId>('hot');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const activeChapterIndex = Math.max(
    0,
    BOOKLET_CHAPTERS.findIndex((cat) => cat.id === activeCategoryId)
  );
  const activeChapter = BOOKLET_CHAPTERS[activeChapterIndex] ?? BOOKLET_CHAPTERS[0];
  const prevChapter =
    activeChapterIndex > 0 ? BOOKLET_CHAPTERS[activeChapterIndex - 1] : null;
  const nextChapter =
    activeChapterIndex < BOOKLET_CHAPTERS.length - 1
      ? BOOKLET_CHAPTERS[activeChapterIndex + 1]
      : null;

  const enrichedById = useMemo(() => {
    const map = new Map<string, EnrichedMenuServiceItem>();
    for (const item of ALL_MENU_SERVICES) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return ALL_MENU_SERVICES.filter((item) => {
      const haystack = `${item.name} ${item.qualifier ?? ''} ${item.subgroupTitle} ${item.categoryLabel} ${item.benefitHint ?? ''}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [isSearching, normalizedQuery]);

  const selectedItems = useMemo(
    () => ALL_MENU_SERVICES.filter((item) => selectedIds.includes(item.id)),
    [selectedIds]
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

  const quickAddOns = useMemo(
    () =>
      QUICK_ADDON_PRIORITY_IDS.map((id) => enrichedById.get(id))
        .filter((item): item is EnrichedMenuServiceItem =>
          Boolean(item && !selectedIds.includes(item.id))
        )
        .slice(0, 3),
    [enrichedById, selectedIds]
  );

  const selectChapter = (nextId: ServiceCategoryId) => {
    const targetIdx = BOOKLET_CHAPTERS.findIndex((c) => c.id === nextId);
    if (targetIdx === -1) return;
    setFlipDirection(targetIdx >= activeChapterIndex ? 1 : -1);
    setActiveCategoryId(nextId);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleCombo = (serviceIds: string[], isAllSelected: boolean) => {
    setSelectedIds((prev) => {
      if (isAllSelected) {
        return prev.filter((id) => !serviceIds.includes(id));
      }
      const next = new Set(prev);
      serviceIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const buildBookingPayload = (): SelectedMenuPayload => {
    const primaryServiceId = selectedItems[0]?.bookingServiceId || 'hd-bridal';
    const listText = selectedItems
      .map((item) =>
        item.qualifier
          ? `${item.name} (${item.qualifier}) - ${item.priceDisplay}`
          : `${item.name} - ${item.priceDisplay}`
      )
      .join(', ');
    const safeMinutes = Math.max(15, totalMinutes);
    const requiredSlots = calculateRequiredSlots(safeMinutes);
    const prefix = `Selected Services (${selectedItems.length}, ${formatEstimatedDuration(safeMinutes)}, ${requiredSlots} ${requiredSlots === 1 ? 'slot' : 'slots'}): `;
    const notesSummary = `${prefix}${listText}`.slice(0, 275);
    const summaryTitle = (
      selectedItems.length === 1
        ? selectedItems[0].name
        : `${selectedItems[0]?.name || 'Salon Services'} + ${selectedItems.length - 1} more`
    ).slice(0, 78);
    const estimatedTotalLabel = `${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''}`.slice(0, 32);

    return {
      primaryServiceId,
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
        `• ${item.name}${item.qualifier ? ` (${item.qualifier})` : ''} — ${item.priceDisplay} (~${item.estimatedMinutes}m)`
    );
    return (
      `Hello BE BLUSH Ambur! I would like to book these salon services:\n\n` +
      `${lines.join('\n')}\n\n` +
      `Estimated Total: ${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''}\n` +
      `Est. Studio Time: ${formatEstimatedDuration(totalMinutes)} (${requiredSlots} consecutive ${
        requiredSlots === 1 ? 'slot' : 'slots'
      })\n` +
      `Please confirm available time slots.`
    );
  }, [selectedItems, estimatedTotal, hasOnwardsItem, totalMinutes]);

  const renderLedgerRow = (item: EnrichedMenuServiceItem, categoryHint?: string) => {
    const isSelected = selectedIds.includes(item.id);
    return (
      <div
        key={item.id}
        className={`group flex items-center justify-between gap-3 sm:gap-4 py-4 px-4 sm:px-6 transition-colors duration-150 ${
          isSelected ? 'bg-[#f7eccd]/50' : 'hover:bg-[#faf7f4]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <p className="font-editorial text-lg sm:text-[1.25rem] font-semibold text-on-surface group-hover:text-primary transition-colors leading-snug">
              {item.name}
            </p>
            <span aria-hidden="true" className="hidden sm:block editorial-dotted-leader" />
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
            {[
              `Service length ${item.estimatedMinutes} mins`,
              item.qualifier,
              categoryHint,
              item.benefitHint,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <span className="text-base sm:text-[17px] font-semibold text-primary tabular-nums whitespace-nowrap">
            {item.priceDisplay}
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => toggleSelect(item.id)}
            aria-pressed={isSelected}
            className={`min-h-[38px] min-w-[82px] px-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer border ${
              isSelected
                ? 'bg-[#003b35] text-[#d6ad45] border-[#003b35]'
                : 'bg-white hover:bg-[#003b35] text-primary hover:text-[#f8f5ec] border-primary/40 hover:border-[#003b35]'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      {/* =====================================================================
       * TOP SMART DISCOVERY BAR + INSTANT 115-SERVICE SEARCH
       * ===================================================================== */}
      <div className="bg-white border border-outline-variant/50 shadow-[0_16px_44px_-28px_rgba(0,40,35,0.14)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Live Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all 115 services (Eyebrow, Waxing, Clean-Up, Keratin, Hair Spa...)"
              aria-label="Search salon services"
              className="w-full min-h-[46px] pl-11 pr-10 py-2.5 porcelain-canvas border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none focus:border-primary transition-colors"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear service search"
                className="w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-on-surface absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
            <span className="font-semibold text-on-surface">{ALL_MENU_SERVICES.length} Services</span>
            <span aria-hidden="true"> · </span>
            <span>Starting ₹30</span>
            <span aria-hidden="true"> · </span>
            <span>Tap + Add to build your Booking Bag</span>
          </p>
        </div>

        {/* Discovery View Mode Tabs */}
        {!isSearching && (
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar pt-3 border-t border-outline-variant/40"
            role="tablist"
            aria-label="Salon menu discovery modes"
          >
            {DISCOVERY_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMode(tab.id)}
                  className={`relative min-h-[42px] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer border ${
                    active
                      ? 'text-[#f8f5ec] border-[#003b35]'
                      : 'text-on-surface-variant hover:text-primary porcelain-canvas border-outline-variant/50'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="be-blush-discovery-tab"
                      transition={LUXURY_SPRING}
                      className="absolute inset-0 bg-[#003b35]"
                    />
                  )}
                  <Icon className={`w-3.5 h-3.5 relative z-10 ${active ? 'text-[#d6ad45]' : 'text-tertiary'}`} />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
       * MAIN MENU EXPERIENCE: SEARCH / SMART DISCOVERY / LUXURY BOOKLET
       * ===================================================================== */}
      {isSearching ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          className="bg-white border border-outline-variant/50 overflow-hidden shadow-xs"
        >
          <div className="px-5 sm:px-7 py-5 porcelain-canvas border-b border-outline-variant/45 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-2xl font-semibold text-on-surface">
                Search Results for &ldquo;{searchQuery.trim()}&rdquo;
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                {searchResults.length}{' '}
                {searchResults.length === 1 ? 'service' : 'services'} found across all 8 chapters
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-primary hover:text-tertiary whitespace-nowrap cursor-pointer"
            >
              Reset Search
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-editorial text-2xl font-medium text-on-surface mb-1">
                No matching service found
              </p>
              <p className="text-sm text-on-surface-variant mb-6">
                Try searching for &ldquo;Eyebrow&rdquo;, &ldquo;De-Tan&rdquo;, &ldquo;Facial&rdquo;,
                &ldquo;Keratin&rdquo;, &ldquo;Waxing&rdquo;, or &ldquo;Manicure&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="editorial-btn-solid min-h-[44px] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer"
              >
                Return to Luxury Booklet
              </button>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/35">
              {searchResults.map((item) =>
                renderLedgerRow(item, `${item.categoryLabel} · ${item.subgroupTitle}`)
              )}
            </div>
          )}
        </motion.div>
      ) : viewMode !== 'booklet' ? (
        <SmartDiscoveryViews
          mode={viewMode}
          selectedIds={selectedIds}
          onToggleItem={toggleSelect}
          onToggleCombo={handleToggleCombo}
        />
      ) : (
        /* INTERACTIVE LUXURY SALON BOOKLET WITH FLIP-STYLE DOTTED-LEADER CHAPTERS */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Mobile Horizontal Chapter Selector Ribbon */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {BOOKLET_CHAPTERS.map((chapter, idx) => {
              const active = chapter.id === activeChapter.id;
              const selectedInChapter = chapter.subgroups.reduce(
                (sum, g) => sum + g.items.filter((i) => selectedIds.includes(i.id)).length,
                0
              );
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => selectChapter(chapter.id)}
                  className={`min-h-[44px] px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#003b35] text-[#d6ad45] border-[#003b35]'
                      : 'bg-white text-on-surface-variant border-outline-variant/60'
                  }`}
                >
                  <span className="font-editorial text-sm italic tabular-nums">
                    0{idx + 1}
                  </span>
                  <span>{chapter.shortLabel}</span>
                  {selectedInChapter > 0 && (
                    <span className="text-[11px] font-bold text-[#d6ad45] tabular-nums">
                      ({selectedInChapter})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Desktop Luxury Emerald Booklet Spine Index */}
          <aside
            aria-label="Salon booklet chapters"
            className="hidden lg:flex lg:col-span-4 flex-col bg-[#002823] text-[#f8f5ec] border border-[#d6ad45]/30 overflow-hidden shadow-[0_24px_56px_-28px_rgba(0,22,18,0.55)] sticky top-24"
          >
            <div className="px-6 py-7 border-b border-[#d6ad45]/20 bg-[#001f1b]/80">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-1.5">
                BE BLUSH Menu Folio
              </p>
              <h3 className="font-editorial text-3xl font-medium text-white">
                8 Curated Chapters
              </h3>
              <p className="text-xs text-[#b7c7b5] mt-1.5 leading-relaxed">
                Select any chapter to flip pages and add treatments directly to your Booking Bag.
              </p>
            </div>

            <nav className="p-2.5 divide-y divide-white/8">
              {BOOKLET_CHAPTERS.map((chapter, idx) => {
                const active = chapter.id === activeChapter.id;
                const allChapterItems = chapter.subgroups.flatMap((g) => g.items);
                const minPrice = Math.min(...allChapterItems.map((i) => i.price));
                const selectedInChapter = allChapterItems.filter((i) =>
                  selectedIds.includes(i.id)
                ).length;

                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => selectChapter(chapter.id)}
                    className="relative w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.04]"
                  >
                    {active && (
                      <motion.span
                        layoutId="booklet-active-chapter"
                        transition={LUXURY_SPRING}
                        className="absolute inset-0 bg-[#003b35] border border-[#d6ad45]/50"
                      />
                    )}
                    <div className="relative z-10 flex items-start gap-3 min-w-0">
                      <span
                        className={`font-editorial italic text-xl font-medium tabular-nums leading-none mt-0.5 ${
                          active ? 'text-[#e6c770]' : 'text-[#b7c7b5]/75'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            active ? 'text-[#e6c770]' : 'text-[#f8f5ec]'
                          }`}
                        >
                          {chapter.shortLabel}
                        </p>
                        <p className="text-[11px] text-[#b7c7b5] tabular-nums mt-0.5">
                          From {formatInr(minPrice)} · {allChapterItems.length} items
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 shrink-0 flex items-center gap-2">
                      {selectedInChapter > 0 && (
                        <span className="min-w-[22px] h-5 px-1.5 bg-[#d6ad45] text-[#002823] text-[11px] font-bold flex items-center justify-center tabular-nums">
                          {selectedInChapter}
                        </span>
                      )}
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          active ? 'text-[#d6ad45] translate-x-0.5' : 'text-[#b7c7b5]/50'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Tactile Dotted-Leader Booklet Spread with Directional Flip Animation */}
          <div className="lg:col-span-8" style={{ perspective: 1400 }}>
            <AnimatePresence mode="wait" custom={flipDirection}>
              <motion.div
                key={activeChapter.id}
                custom={flipDirection}
                initial={{
                  opacity: 0,
                  rotateY: flipDirection > 0 ? 10 : -10,
                  x: flipDirection > 0 ? 26 : -26,
                }}
                animate={{
                  opacity: 1,
                  rotateY: 0,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  rotateY: flipDirection > 0 ? -8 : 8,
                  x: flipDirection > 0 ? -20 : 20,
                }}
                transition={{ duration: 0.36, ease: LUXURY_EASE }}
                style={{ transformStyle: 'preserve-3d' }}
                className="bg-white border border-outline-variant/50 shadow-[0_24px_60px_-30px_rgba(0,40,35,0.16)] overflow-hidden"
              >
                {/* Spread Editorial Header */}
                <div className="p-6 sm:p-9 porcelain-canvas border-b border-outline-variant/45 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="max-w-xl">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-tertiary font-semibold mb-2 tabular-nums">
                      Chapter 0{activeChapterIndex + 1} of 0{BOOKLET_CHAPTERS.length} · BE BLUSH
                      Ambur
                    </p>
                    <h3 className="font-editorial text-3xl sm:text-[2.2rem] font-medium text-on-surface text-balance leading-[1.12]">
                      {activeChapter.title}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-2.5 leading-relaxed">
                      {activeChapter.tagline}
                    </p>
                  </div>

                  {activeChapter.image ? (
                    <div className="w-full sm:w-44 h-28 overflow-hidden shrink-0 border border-outline-variant/50 bg-surface-container">
                      <ResilientImage
                        src={activeChapter.image}
                        alt={activeChapter.imageAlt || activeChapter.title}
                        fallbackTitle={activeChapter.shortLabel}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="hidden sm:flex w-32 h-24 bg-[#002823] border border-[#d6ad45]/40 flex-col items-center justify-center shrink-0 text-center px-3">
                      <span className="font-editorial italic text-3xl font-medium text-[#e6c770] leading-none">
                        0{activeChapterIndex + 1}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-[#b7c7b5] mt-1">
                        {activeChapter.shortLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Chapter Subgroups Dotted-Leader Ledgers */}
                <div className="p-4 sm:p-8 space-y-8 bg-white">
                  {activeChapter.subgroups.map((subgroup) => {
                    const rawItems = subgroup.isWaxingGroup
                      ? subgroup.items.filter((item) => item.waxingVariant === waxingVariant)
                      : subgroup.items;

                    const itemsToShow = rawItems
                      .map((i) => enrichedById.get(i.id))
                      .filter((x): x is EnrichedMenuServiceItem => Boolean(x));

                    return (
                      <div
                        key={subgroup.id}
                        className="border border-outline-variant/45 overflow-hidden"
                      >
                        <div className="px-4 sm:px-6 py-4 porcelain-canvas border-b border-outline-variant/40 flex flex-col gap-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <h4 className="font-editorial text-2xl font-semibold text-on-surface">
                                {subgroup.title}
                              </h4>
                              {subgroup.subtitle && (
                                <p className="text-xs text-on-surface-variant mt-0.5">
                                  {subgroup.subtitle}
                                </p>
                              )}
                            </div>
                            <span className="text-xs text-on-surface-variant tabular-nums inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-tertiary" />
                              <span>{itemsToShow.length} treatments</span>
                            </span>
                          </div>

                          {/* Preserved Hot / Flavour / Roll-On Waxing Variant Switcher */}
                          {subgroup.isWaxingGroup && (
                            <div
                              className="inline-flex p-1 bg-white border border-outline-variant/65 self-start"
                              role="tablist"
                              aria-label="Waxing formula options"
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
                                    className={`relative min-h-[36px] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer ${
                                      active
                                        ? 'text-[#f8f5ec]'
                                        : 'text-on-surface-variant hover:text-primary'
                                    }`}
                                  >
                                    {active && (
                                      <motion.span
                                        layoutId="waxing-formula-tab"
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

                        <div className="divide-y divide-outline-variant/30 bg-white">
                          {itemsToShow.map((item) => renderLedgerRow(item))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Booklet Flip Pager Footer */}
                <div className="px-5 sm:px-8 py-5 porcelain-canvas border-t border-outline-variant/45 flex items-center justify-between gap-3">
                  {prevChapter ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(prevChapter.id)}
                      className="editorial-btn-outline min-h-[44px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="truncate max-w-[130px] sm:max-w-none">
                        {prevChapter.shortLabel}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[11px] uppercase tracking-[0.16em] text-on-surface-variant">
                      Chapter 01
                    </span>
                  )}

                  <span className="text-xs font-medium text-tertiary tabular-nums hidden sm:inline">
                    Page 0{activeChapterIndex + 1} / 0{BOOKLET_CHAPTERS.length}
                  </span>

                  {nextChapter ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(nextChapter.id)}
                      className="editorial-btn-solid min-h-[44px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="truncate max-w-[130px] sm:max-w-none">
                        Next: {nextChapter.shortLabel}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectChapter(BOOKLET_CHAPTERS[0].id)}
                      className="editorial-btn-outline min-h-[44px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Back to Chapter 01</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Animated Floating Booking Bag Dock & Slide-Up Review Sheet */}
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
