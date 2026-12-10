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
import { LUXURY_EASE } from './EditorialMotion';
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
        className={`flex items-center justify-between gap-3 py-3.5 px-4 sm:px-5 transition-colors duration-150 ${
          isSelected ? 'bg-[#f7eccd]/55' : 'hover:bg-surface-container-low/70'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <p className="text-sm sm:text-[15px] font-medium text-on-surface leading-snug">
              {item.name}
            </p>
            <span className="hidden sm:inline-block flex-1 border-b border-dotted border-outline-variant/65 mx-1 translate-y-[-3px]" />
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
            {[
              `Est. ${item.estimatedMinutes} min`,
              item.qualifier,
              categoryHint,
              item.benefitHint,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-3.5 shrink-0">
          <span className="text-sm sm:text-[15px] font-semibold text-primary tabular-nums whitespace-nowrap">
            {item.priceDisplay}
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => toggleSelect(item.id)}
            aria-pressed={isSelected}
            className={`min-h-[40px] min-w-[82px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isSelected
                ? 'bg-[#003b35] text-[#d6ad45] shadow-xs'
                : 'bg-surface-container-low hover:bg-[#d6ad45] text-primary hover:text-[#003b35] border border-outline-variant/50'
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
    <div className="flex flex-col gap-7">
      {/* =====================================================================
       * TOP SMART DISCOVERY BAR + INSTANT 115-SERVICE SEARCH
       * ===================================================================== */}
      <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/55 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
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
              className="w-full min-h-[46px] pl-11 pr-10 py-2.5 bg-surface border border-outline-variant/65 rounded-full text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear service search"
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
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
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar pt-1 border-t border-outline-variant/35"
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
                  className={`relative min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer ${
                    active
                      ? 'text-[#003b35]'
                      : 'text-on-surface-variant hover:text-on-surface bg-surface-container-low/75'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="be-blush-discovery-tab"
                      transition={{ duration: 0.26, ease: LUXURY_EASE }}
                      className="absolute inset-0 rounded-full bg-[#d6ad45]"
                    />
                  )}
                  <Icon className={`w-4 h-4 relative z-10 ${active ? 'text-[#003b35]' : 'text-tertiary'}`} />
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
        <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/50 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 bg-surface-container-low/80 border-b border-outline-variant/40 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-xl font-semibold text-on-surface">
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
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              Reset Search
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-medium text-on-surface mb-1">No matching service found</p>
              <p className="text-sm text-on-surface-variant mb-4">
                Try searching for &ldquo;Eyebrow&rdquo;, &ldquo;De-Tan&rdquo;, &ldquo;Facial&rdquo;,
                &ldquo;Keratin&rdquo;, &ldquo;Waxing&rdquo;, or &ldquo;Manicure&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Return to Luxury Booklet
              </button>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/30">
              {searchResults.map((item) =>
                renderLedgerRow(item, `${item.categoryLabel} · ${item.subgroupTitle}`)
              )}
            </div>
          )}
        </div>
      ) : viewMode !== 'booklet' ? (
        <SmartDiscoveryViews
          mode={viewMode}
          selectedIds={selectedIds}
          onToggleItem={toggleSelect}
          onToggleCombo={handleToggleCombo}
        />
      ) : (
        /* INTERACTIVE LUXURY SALON BOOKLET WITH FLIP-STYLE CHAPTER VIEWS */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                  className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#003b35] text-[#d6ad45] border-[#d6ad45]/60'
                      : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/55'
                  }`}
                >
                  <span className="font-editorial text-sm tabular-nums">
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
            className="hidden lg:flex lg:col-span-4 flex-col bg-[#003b35] text-[#f8f5ec] rounded-3xl border border-[#d6ad45]/35 overflow-hidden shadow-md sticky top-24"
          >
            <div className="px-6 py-6 border-b border-[#d6ad45]/20 bg-[#002b26]/70">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#d6ad45] font-semibold mb-1">
                BE BLUSH Menu Folio
              </p>
              <h3 className="font-serif-display text-2xl font-semibold text-white">
                8 Curated Chapters
              </h3>
              <p className="text-xs text-[#b7c7b5] mt-1 leading-relaxed">
                Select any chapter to flip pages and add treatments directly to your Booking Bag.
              </p>
            </div>

            <nav className="p-3 divide-y divide-white/8">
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
                    className={`w-full text-left px-4 py-3.5 rounded-2xl transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      active
                        ? 'bg-[#002b26] border border-[#d6ad45]/55'
                        : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`font-editorial text-lg font-semibold tabular-nums leading-none mt-0.5 ${
                          active ? 'text-[#d6ad45]' : 'text-[#b7c7b5]/75'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            active ? 'text-[#d6ad45]' : 'text-[#f8f5ec]'
                          }`}
                        >
                          {chapter.shortLabel}
                        </p>
                        <p className="text-[11px] text-[#b7c7b5] tabular-nums mt-0.5">
                          From {formatInr(minPrice)} · {allChapterItems.length} items
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {selectedInChapter > 0 && (
                        <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-[#d6ad45] text-[#003b35] text-[11px] font-bold flex items-center justify-center tabular-nums">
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

          {/* Right Tactile Booklet Spread with Directional Flip Animation */}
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
                className="bg-surface-container-lowest rounded-3xl border border-[#d6ad45]/35 shadow-sm overflow-hidden"
              >
                {/* Spread Editorial Header */}
                <div className="p-6 sm:p-8 bg-gradient-to-br from-[#fcfaf4] via-white to-[#f8f5ec] border-b border-outline-variant/45 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="max-w-xl">
                    <p className="text-xs uppercase tracking-[0.16em] text-tertiary font-semibold mb-1.5 tabular-nums">
                      Chapter 0{activeChapterIndex + 1} of 0{BOOKLET_CHAPTERS.length} · BE BLUSH
                      Ambur
                    </p>
                    <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface text-balance leading-tight">
                      {activeChapter.title}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                      {activeChapter.tagline}
                    </p>
                  </div>

                  {activeChapter.image ? (
                    <div className="w-full sm:w-44 h-28 rounded-2xl overflow-hidden shrink-0 border border-[#d6ad45]/35 bg-surface-container">
                      <ResilientImage
                        src={activeChapter.image}
                        alt={activeChapter.imageAlt || activeChapter.title}
                        fallbackTitle={activeChapter.shortLabel}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="hidden sm:flex w-32 h-24 rounded-2xl bg-[#003b35] border border-[#d6ad45]/40 flex-col items-center justify-center shrink-0 text-center px-3">
                      <span className="font-editorial text-3xl font-semibold text-[#d6ad45] leading-none">
                        0{activeChapterIndex + 1}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#b7c7b5] mt-1">
                        {activeChapter.shortLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Chapter Subgroups Ledgers */}
                <div className="p-4 sm:p-7 space-y-7 bg-surface/40">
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
                        className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 overflow-hidden"
                      >
                        <div className="px-4 sm:px-5 py-4 bg-surface-container-low/75 border-b border-outline-variant/35 flex flex-col gap-3">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <h4 className="font-serif-display text-xl font-semibold text-on-surface">
                                {subgroup.title}
                              </h4>
                              {subgroup.subtitle && (
                                <p className="text-xs text-on-surface-variant mt-0.5">
                                  {subgroup.subtitle}
                                </p>
                              )}
                            </div>
                            <span className="text-xs text-on-surface-variant tabular-nums inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-tertiary" />
                              <span>{itemsToShow.length} treatments</span>
                            </span>
                          </div>

                          {/* Preserved Hot / Flavour / Roll-On Waxing Variant Switcher */}
                          {subgroup.isWaxingGroup && (
                            <div
                              className="inline-flex p-1 bg-surface rounded-full border border-outline-variant/60 self-start"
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
                                    className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                      active
                                        ? 'bg-[#003b35] text-[#d6ad45]'
                                        : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                  >
                                    {tab.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="divide-y divide-outline-variant/30">
                          {itemsToShow.map((item) => renderLedgerRow(item))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Booklet Flip Pager Footer */}
                <div className="px-5 sm:px-7 py-4 bg-surface-container-lowest border-t border-outline-variant/45 flex items-center justify-between gap-3">
                  {prevChapter ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(prevChapter.id)}
                      className="min-h-[44px] px-4 py-2 rounded-full border border-outline-variant/65 hover:border-primary text-xs sm:text-sm font-semibold text-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-primary" />
                      <span className="truncate max-w-[130px] sm:max-w-none">
                        {prevChapter.shortLabel}
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs text-on-surface-variant">Chapter 01</span>
                  )}

                  <span className="text-xs font-medium text-tertiary tabular-nums hidden sm:inline">
                    Page 0{activeChapterIndex + 1} / 0{BOOKLET_CHAPTERS.length}
                  </span>

                  {nextChapter ? (
                    <button
                      type="button"
                      onClick={() => selectChapter(nextChapter.id)}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-[#003b35] hover:bg-[#07524a] text-[#f8f5ec] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="truncate max-w-[130px] sm:max-w-none">
                        Next: {nextChapter.shortLabel}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#d6ad45]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectChapter(BOOKLET_CHAPTERS[0].id)}
                      className="min-h-[44px] px-4 py-2 rounded-full border border-primary/40 hover:border-primary text-xs sm:text-sm font-semibold text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
