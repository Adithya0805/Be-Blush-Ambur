import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Clock, ExternalLink, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import { EnrichedMenuServiceItem } from '../../data/serviceMenuData';
import {
  formatServicePriceLocalized,
  getLocalizedServiceName,
  usePublishedServicesCatalog,
} from '../../lib/servicesCatalog';
import type { PortalLanguage } from '../../onboarding/types';
import { LUXURY_EASE, LUXURY_SPRING } from '../EditorialMotion';

interface StudioServicePickerProps {
  lang: PortalLanguage;
  selectedIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearAll: () => void;
  onOpenFullMenuPage?: () => void;
  onOpenBag?: () => void;
}

type TabCategoryId = 'threading' | 'skin' | 'hair' | 'spa' | 'saree' | 'nails';

interface CategoryTabDef {
  id: TabCategoryId;
  en: string;
  ta: string;
  match: (item: EnrichedMenuServiceItem) => boolean;
}

const BOOKING_CATEGORY_TABS: CategoryTabDef[] = [
  {
    id: 'threading',
    en: 'Threading & Wax',
    ta: 'த்ரெடிங் & வாக்ஸ்',
    match: (item) =>
      item.categoryId === 'threading' ||
      Boolean(item.waxingVariant) ||
      item.subgroupTitle.toLowerCase().includes('wax'),
  },
  {
    id: 'skin',
    en: 'Skin & Hydra',
    ta: 'சருமம் & ஹைட்ரா',
    match: (item) =>
      item.categoryId === 'skincare' &&
      !item.waxingVariant &&
      !item.subgroupTitle.toLowerCase().includes('wax'),
  },
  {
    id: 'hair',
    en: 'Hair & Keratin',
    ta: 'கூந்தல் & கெராட்டின்',
    match: (item) =>
      item.categoryId === 'hair' ||
      item.categoryId === 'additional' ||
      item.subgroupTitle.toLowerCase().includes('hair'),
  },
  {
    id: 'spa',
    en: 'Spa & Mani-Pedi',
    ta: 'ஸ்பா & மெனிக்யூர்',
    match: (item) => item.categoryId === 'spa' || item.categoryId === 'handfoot',
  },
  {
    id: 'saree',
    en: 'Saree Draping',
    ta: 'புடவை உடுத்தல்',
    match: (item) =>
      item.id.startsWith('sr-') || item.subgroupTitle.toLowerCase().includes('saree'),
  },
  {
    id: 'nails',
    en: 'Nail Art',
    ta: 'நெயில் ஆர்ட்',
    match: (item) => item.categoryId === 'nailart',
  },
];

function detectCategoryForIds(
  ids: string[],
  services: EnrichedMenuServiceItem[]
): TabCategoryId | null {
  if (ids.length > 0) {
    const first = services.find((item) => item.id === ids[0]);
    if (first) {
      const matched = BOOKING_CATEGORY_TABS.find((tab) => tab.match(first));
      if (matched) return matched.id;
    }
  }
  // Never auto-pick Skin & Hydra when no service is preselected
  return null;
}

function formatMinutesLabel(minutes: number, lang: PortalLanguage): string {
  if (lang === 'ta') return `${minutes} நிமிடம்`;
  return `${minutes} mins`;
}

export const StudioServicePicker: React.FC<StudioServicePickerProps> = ({
  lang,
  selectedIds,
  onToggleService,
  onClearAll,
  onOpenFullMenuPage,
  onOpenBag,
}) => {
  const publishedServices = usePublishedServicesCatalog();
  const [activeTab, setActiveTab] = useState<TabCategoryId | null>(() =>
    detectCategoryForIds(selectedIds, publishedServices)
  );

  // If user comes back with newly bagged items and no tab is open yet, gently reveal their category
  useEffect(() => {
    if (activeTab === null && selectedIds.length > 0) {
      const detected = detectCategoryForIds(selectedIds, publishedServices);
      if (detected) setActiveTab(detected);
    }
  }, [selectedIds, activeTab, publishedServices]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const enrichedById = useMemo(() => {
    const map = new Map<string, EnrichedMenuServiceItem>();
    for (const item of publishedServices) {
      map.set(item.id, item);
    }
    return map;
  }, [publishedServices]);

  const selectedItems = useMemo(
    () =>
      selectedIds
        .map((id) => enrichedById.get(id))
        .filter((item): item is EnrichedMenuServiceItem => Boolean(item)),
    [selectedIds, enrichedById]
  );

  const activeCategoryDef = useMemo(
    () => (activeTab ? BOOKING_CATEGORY_TABS.find((t) => t.id === activeTab) ?? null : null),
    [activeTab]
  );

  const visibleItems = useMemo(
    () =>
      activeCategoryDef
        ? publishedServices.filter((item) => activeCategoryDef.match(item))
        : [],
    [activeCategoryDef, publishedServices]
  );

  const countByTab = useMemo(() => {
    const counts: Record<TabCategoryId, number> = {
      threading: 0,
      skin: 0,
      hair: 0,
      spa: 0,
      saree: 0,
      nails: 0,
    };
    for (const item of selectedItems) {
      const tab = BOOKING_CATEGORY_TABS.find((t) => t.match(item));
      if (tab) counts[tab.id] += 1;
    }
    return counts;
  }, [selectedItems]);

  return (
    <div className="space-y-4">
      {/* Category Header + Browse Full Menu Link */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9E7828]">
          {lang === 'ta'
            ? 'சேவை வகையைத் தேர்ந்தெடுக்கவும்'
            : 'Choose a Category to Add Services to Your Bag'}
        </p>

        {onOpenFullMenuPage && (
          <button
            type="button"
            onClick={onOpenFullMenuPage}
            className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#062619] hover:text-[#9E7828] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>
              {lang === 'ta'
                ? `முழு மெனு (${publishedServices.length})`
                : `Browse Full Menu (${publishedServices.length})`}
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Wrapped Full-Name Architectural Category Tabs (None auto-selected on fresh load) */}
      <div
        role="tablist"
        aria-label={lang === 'ta' ? 'சேவை வகைகள்' : 'Service categories'}
        className="flex flex-wrap items-center gap-2"
      >
        {BOOKING_CATEGORY_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const picked = countByTab[tab.id];
          return (
            <motion.button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab((prev) => (prev === tab.id ? null : tab.id))}
              className={`relative min-h-[40px] px-3.5 py-2 rounded-sm text-[11px] font-semibold uppercase tracking-[0.1em] border transition-colors cursor-pointer inline-flex items-center gap-1.5 overflow-hidden ${
                isActive
                  ? 'border-[#062619] border-b-2 border-b-[#D4AF37] text-[#FDFBF7]'
                  : 'bg-[#FAF8F4] text-[#4E5852] border-[#E2D7C5] hover:border-[#D4AF37] hover:text-[#13221B]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="studio-picker-tab-active"
                  transition={LUXURY_SPRING}
                  className="absolute inset-0 bg-[#062619]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{lang === 'ta' ? tab.ta : tab.en}</span>
              {picked > 0 && (
                <span
                  className={`relative z-10 text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-sm ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#062619]'
                      : 'bg-[#062619] text-[#E5C158]'
                  }`}
                >
                  {picked}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Category Prompt or Animated Selectable Service List */}
      <AnimatePresence mode="wait">
        {!activeCategoryDef ? (
          <motion.div
            key="select-prompt"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            className="rounded-sm border border-dashed border-[#D4AF37]/65 bg-[#FAF8F4] px-5 py-7 text-center space-y-2"
          >
            <Sparkles className="w-5 h-5 text-[#B88A24] mx-auto" />
            <p className="text-sm font-semibold text-[#13221B]">
              {lang === 'ta'
                ? 'மேலே உள்ள ஒரு சேவை வகையைத் தட்டி சிகிச்சைகளைப் பாருங்கள்'
                : 'Tap any category above to view treatments & add to your Bag'}
            </p>
            <p className="text-xs text-[#4E5852]">
              {lang === 'ta'
                ? 'நீங்கள் தேர்ந்தெடுக்கும் அனைத்து சேவைகளும் உங்கள் பையில் சேர்ந்து படி 3-இல் நேரத்துடன் காட்டப்படும்.'
                : 'Every treatment you pick is saved in your Bag and listed with estimated time in Step 3.'}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={activeCategoryDef.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="rounded-sm border border-[#E2D7C5] bg-[#FAF8F4] overflow-hidden"
          >
            <div className="px-4 py-2.5 bg-[#062619] text-[#FDFBF7] flex items-center justify-between gap-2 border-b border-[#D4AF37]/30">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E5C158]">
                {lang === 'ta' ? activeCategoryDef.ta : activeCategoryDef.en}
              </span>
              <span className="text-[11px] text-[#C6D5CC] tabular-nums">
                {visibleItems.length} {lang === 'ta' ? 'சேவைகள்' : 'treatments'}
              </span>
            </div>

            <div className="divide-y divide-[#E2D7C5]/75 max-h-[340px] overflow-y-auto">
              {visibleItems.map((item) => {
                const isSelected = selectedSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleService(item.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#F4EFE4]' : 'bg-[#FAF8F4] hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold leading-snug break-words ${
                          isSelected ? 'text-[#062619]' : 'text-[#13221B]'
                        }`}
                      >
                        {getLocalizedServiceName(item, lang)}
                      </p>
                      <p className="text-xs text-[#4E5852] mt-0.5 tabular-nums inline-flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#9E7828]" />
                          {formatMinutesLabel(item.estimatedMinutes, lang)}
                        </span>
                        {item.qualifier ? <span>· {item.qualifier}</span> : null}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-sm font-bold text-[#062619] tabular-nums">
                        {formatServicePriceLocalized(item.price, Boolean(item.isOnwards), lang)}
                      </span>

                      <span
                        aria-hidden="true"
                        className={`min-h-[32px] px-2.5 py-1 rounded-sm border text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center gap-1 transition-colors ${
                          isSelected
                            ? 'bg-[#062619] border-[#062619] text-[#E5C158]'
                            : 'bg-white border-[#D4AF37]/75 text-[#062619]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>{lang === 'ta' ? 'பையில்' : 'In Bag'}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === 'ta' ? 'சேர்' : 'Add'}</span>
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selected Bag Chips + Quick Review Bag Button */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            className="pt-1 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-1.5 flex-1">
              <AnimatePresence>
                {selectedItems.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.82 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ duration: 0.18, ease: LUXURY_EASE }}
                    onClick={() => onToggleService(item.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#062619] border border-[#D4AF37]/60 text-xs font-medium text-[#FDFBF7] hover:bg-[#0B3524] transition-colors cursor-pointer"
                  >
                    <span className="max-w-[180px] truncate">
                      {getLocalizedServiceName(item, lang)}
                    </span>
                    <X className="w-3 h-3 text-[#E5C158] shrink-0" />
                  </motion.button>
                ))}
              </AnimatePresence>
              {selectedItems.length > 1 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#A62626] hover:underline px-1.5 py-1 cursor-pointer"
                >
                  {lang === 'ta' ? 'அனைத்தையும் நீக்கு' : 'Clear Bag'}
                </button>
              )}
            </div>

            {onOpenBag && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onOpenBag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FAF4E4] border border-[#D4AF37]/70 text-[11px] font-bold uppercase tracking-[0.12em] text-[#062619] cursor-pointer shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#9E7828]" />
                <span>
                  {lang === 'ta'
                    ? `பையைப் பார் (${selectedItems.length})`
                    : `Open Bag (${selectedItems.length})`}
                </span>
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
