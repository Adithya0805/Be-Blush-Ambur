import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import { ALL_MENU_SERVICES, EnrichedMenuServiceItem } from '../../data/serviceMenuData';
import type { PortalLanguage } from '../../onboarding/types';

interface StudioServicePickerProps {
  lang: PortalLanguage;
  selectedIds: string[];
  onToggleService: (serviceId: string) => void;
  onClearAll: () => void;
  onOpenFullMenuPage?: () => void;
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
    en: 'Threading',
    ta: 'த்ரெட்டிங்',
    match: (item) => item.categoryId === 'threading',
  },
  {
    id: 'skin',
    en: 'Skin & Hydra',
    ta: 'சருமம் & ஹைட்ரா',
    match: (item) => item.categoryId === 'skincare',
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
    en: 'Spa Therapy',
    ta: 'ஸ்பா சிகிச்சை',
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

function detectCategoryForIds(ids: string[]): TabCategoryId {
  if (ids.length > 0) {
    const first = ALL_MENU_SERVICES.find((item) => item.id === ids[0]);
    if (first) {
      const matched = BOOKING_CATEGORY_TABS.find((tab) => tab.match(first));
      if (matched) return matched.id;
    }
  }
  return 'skin';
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
}) => {
  const [activeTab, setActiveTab] = useState<TabCategoryId>(() =>
    detectCategoryForIds(selectedIds)
  );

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

  const activeCategoryDef = useMemo(
    () => BOOKING_CATEGORY_TABS.find((t) => t.id === activeTab) ?? BOOKING_CATEGORY_TABS[1],
    [activeTab]
  );

  const visibleItems = useMemo(
    () => ALL_MENU_SERVICES.filter((item) => activeCategoryDef.match(item)),
    [activeCategoryDef]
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
      {/* Sharp Architectural Category Tabs + Browse Full Menu Link */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={lang === 'ta' ? 'சேவை வகைகள்' : 'Service categories'}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 flex-1"
        >
          {BOOKING_CATEGORY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const picked = countByTab[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-sm text-[11px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#0f2b22] text-[#faf7f2] border-[#0f2b22] border-b-2 border-b-[#c59a38]'
                    : 'bg-[#faf7f2] text-[#635a52] border-[#e2d7c5] hover:border-[#c59a38] hover:text-[#1e1a17]'
                }`}
              >
                <span>{lang === 'ta' ? tab.ta : tab.en}</span>
                {picked > 0 && (
                  <span
                    className={`text-[10px] tabular-nums ${
                      isActive ? 'text-[#c59a38]' : 'text-[#9e7828]'
                    }`}
                  >
                    ({picked})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {onOpenFullMenuPage && (
          <button
            type="button"
            onClick={onOpenFullMenuPage}
            className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0f2b22] hover:text-[#9e7828] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span>{lang === 'ta' ? 'முழு மெனு' : 'Full Menu'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Crisp Selectable Service Rows */}
      <div className="rounded-sm border border-[#e2d7c5] bg-[#faf7f2] divide-y divide-[#e2d7c5]/75 max-h-[310px] overflow-y-auto">
        {visibleItems.map((item) => {
          const isSelected = selectedSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleService(item.id)}
              aria-pressed={isSelected}
              className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                isSelected ? 'bg-[#f2ebe1]' : 'bg-[#faf7f2] hover:bg-white'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold leading-snug break-words ${
                    isSelected ? 'text-[#0f2b22]' : 'text-[#1e1a17]'
                  }`}
                >
                  {item.name}
                </p>
                <p className="text-xs text-[#635a52] mt-0.5 tabular-nums">
                  {formatMinutesLabel(item.estimatedMinutes, lang)}
                  {item.qualifier ? ` · ${item.qualifier}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-semibold text-[#0f2b22] tabular-nums">
                  {item.priceDisplay}
                </span>

                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-[2px] border flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-[#0f2b22] border-[#0f2b22] text-[#c59a38]'
                      : 'bg-white border-[#d2c5b0] text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Service Chips + Mobile Full Menu Link */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {selectedItems.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 flex-1">
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleService(item.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-[#0f2b22] border border-[#c59a38]/60 text-xs font-medium text-[#faf7f2] hover:bg-[#163b2f] transition-colors cursor-pointer"
              >
                <span className="max-w-[165px] truncate">{item.name}</span>
                <X className="w-3 h-3 text-[#c59a38] shrink-0" />
              </button>
            ))}
            {selectedItems.length > 1 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#635a52] hover:text-[#0f2b22] px-1.5 py-1 cursor-pointer"
              >
                {lang === 'ta' ? 'அழி' : 'Clear'}
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs text-[#635a52]">
            {lang === 'ta'
              ? 'சேவையைத் தேர்ந்தெடுக்க தட்டவும் (நீக்க மீண்டும் தட்டவும்)'
              : 'Tap any service to select · Tap again to unselect'}
          </span>
        )}

        {onOpenFullMenuPage && (
          <button
            type="button"
            onClick={onOpenFullMenuPage}
            className="sm:hidden inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0f2b22] hover:text-[#9e7828] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{lang === 'ta' ? 'முழு மெனு' : 'Full Menu'}</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
