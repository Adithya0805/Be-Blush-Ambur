import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  Plus,
  Check,
  CalendarCheck,
  MessageCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ALL_MENU_SERVICES,
  MenuServiceItem,
  SERVICE_MENU_CATEGORIES,
  ServiceCategoryId,
  WaxingVariantId,
} from '../data/serviceMenuData';
import { ResilientImage } from './ResilientImage';

export interface SelectedMenuPayload {
  primaryServiceId: string;
  notesSummary: string;
}

interface SalonRateCardProps {
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

const WAXING_TABS: Array<{ id: WaxingVariantId; label: string }> = [
  { id: 'hot', label: 'Hot Wax' },
  { id: 'flavour', label: 'Flavour Wax' },
  { id: 'rollon', label: 'Roll-On Wax' },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const SalonRateCard: React.FC<SalonRateCardProps> = ({ onBookSelectedServices }) => {
  const [activeCategoryId, setActiveCategoryId] = useState<ServiceCategoryId>('makeup');
  const [waxingVariant, setWaxingVariant] = useState<WaxingVariantId>('hot');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [trayExpanded, setTrayExpanded] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const activeCategory =
    SERVICE_MENU_CATEGORIES.find((cat) => cat.id === activeCategoryId) ??
    SERVICE_MENU_CATEGORIES[0];

  const searchResults = useMemo(() => {
    if (!isSearching) return [];
    return ALL_MENU_SERVICES.filter((item) => {
      const haystack = `${item.name} ${item.qualifier ?? ''} ${item.subgroupTitle} ${item.categoryLabel}`.toLowerCase();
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

  const hasOnwardsItem = useMemo(
    () => selectedItems.some((item) => item.isOnwards),
    [selectedItems]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
    const prefix = `Selected Services (${selectedItems.length}): `;
    const notesSummary = `${prefix}${listText}`.slice(0, 275);
    return { primaryServiceId, notesSummary };
  };

  const whatsappMessage = useMemo(() => {
    if (selectedItems.length === 0) return '';
    const lines = selectedItems.map(
      (item) =>
        `• ${item.name}${item.qualifier ? ` (${item.qualifier})` : ''} — ${item.priceDisplay}`
    );
    return (
      `Hello BE BLUSH Ambur! I would like to book these salon services:\n\n` +
      `${lines.join('\n')}\n\n` +
      `Estimated Total: ${formatInr(estimatedTotal)}${hasOnwardsItem ? ' onwards' : ''}\n` +
      `Please confirm available time slots.`
    );
  }, [selectedItems, estimatedTotal, hasOnwardsItem]);

  const renderServiceRow = (item: MenuServiceItem, categoryHint?: string) => {
    const isSelected = selectedIds.includes(item.id);
    return (
      <div
        key={item.id}
        className={`flex items-center justify-between gap-3 py-3.5 px-4 transition-colors duration-150 ${
          isSelected ? 'bg-accent-gold-soft/55' : 'hover:bg-surface-container-low/80'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm sm:text-[15px] font-medium text-on-surface leading-snug">
            {item.name}
          </p>
          {(item.qualifier || categoryHint) && (
            <p className="text-xs text-on-surface-variant mt-0.5">
              {[item.qualifier, categoryHint].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <span className="text-sm sm:text-[15px] font-semibold text-primary tabular-nums whitespace-nowrap">
            {item.priceDisplay}
          </span>
          <button
            type="button"
            onClick={() => toggleSelect(item.id)}
            aria-pressed={isSelected}
            className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isSelected
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low hover:bg-primary-fixed/60 text-primary border border-outline-variant/45'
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
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Search & Rate Card Summary Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 115 services (e.g. Eyebrow, Hydra Facial, Keratin, Saree, Waxing)..."
            aria-label="Search salon services"
            className="w-full pl-11 pr-10 py-3 bg-surface-container-lowest border border-outline-variant/55 rounded-full text-sm text-on-surface placeholder:text-on-surface-variant/65 focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear service search"
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
          <span className="font-semibold text-on-surface">{ALL_MENU_SERVICES.length} Services</span>
          <span aria-hidden="true"> · </span>
          <span>8 Categories</span>
          <span aria-hidden="true"> · </span>
          <span>Tap + Add to build your visit</span>
        </p>
      </div>

      {/* 8-Category Horizontal Tab Navigation */}
      {!isSearching && (
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="tablist"
          aria-label="Salon service categories"
        >
          {SERVICE_MENU_CATEGORIES.map((category) => {
            const isActive = category.id === activeCategoryId;
            const totalInCategory = category.subgroups.reduce(
              (sum, grp) => sum + grp.items.length,
              0
            );
            const selectedInCategory = category.subgroups.reduce(
              (sum, grp) =>
                sum + grp.items.filter((item) => selectedIds.includes(item.id)).length,
              0
            );

            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategoryId(category.id)}
                className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-lowest border border-outline-variant/45 text-on-surface-variant hover:text-on-surface hover:border-primary/40'
                }`}
              >
                <span>{category.shortLabel}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    isActive ? 'text-on-primary/80' : 'text-on-surface-variant/75'
                  }`}
                >
                  {selectedInCategory > 0 ? `${selectedInCategory}/${totalInCategory}` : totalInCategory}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Rate Card Display */}
      {isSearching ? (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 overflow-hidden">
          <div className="px-5 py-4 bg-surface-container-low/70 border-b border-outline-variant/30 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                Search Results for &ldquo;{searchQuery.trim()}&rdquo;
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                {searchResults.length} matching {searchResults.length === 1 ? 'service' : 'services'} found across all categories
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
              <p className="text-base font-medium text-on-surface mb-1">
                No matching service found
              </p>
              <p className="text-sm text-on-surface-variant mb-4">
                Try searching for &ldquo;Facial&rdquo;, &ldquo;Keratin&rdquo;, &ldquo;Waxing&rdquo;, &ldquo;Pedicure&rdquo;, or &ldquo;Makeup&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer"
              >
                Show Full Rate Card
              </button>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/25">
              {searchResults.map((item) =>
                renderServiceRow(item, `${item.categoryLabel} · ${item.subgroupTitle}`)
              )}
            </div>
          )}
        </div>
      ) : (
        <div role="tabpanel" className="flex flex-col gap-6">
          {/* Category Intro Strip */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/35 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.14em] text-tertiary font-semibold mb-1">
                BE BLUSH Ambur Rate Card · {activeCategory.shortLabel}
              </p>
              <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface text-balance">
                {activeCategory.title}
              </h3>
              <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                {activeCategory.tagline}
              </p>
            </div>

            {activeCategory.image && (
              <div className="w-full sm:w-44 h-28 rounded-xl overflow-hidden shrink-0 border border-outline-variant/30 bg-surface-container">
                <ResilientImage
                  src={activeCategory.image}
                  alt={activeCategory.imageAlt || activeCategory.title}
                  fallbackTitle={activeCategory.shortLabel}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Subgroups Grid */}
          <div
            className={`grid grid-cols-1 gap-6 ${
              activeCategory.subgroups.length > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {activeCategory.subgroups.map((subgroup) => {
              const itemsToShow = subgroup.isWaxingGroup
                ? subgroup.items.filter((item) => item.waxingVariant === waxingVariant)
                : subgroup.items;

              return (
                <div
                  key={subgroup.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant/35 overflow-hidden flex flex-col"
                >
                  <div className="px-5 py-4 bg-surface-container-low/65 border-b border-outline-variant/30 flex flex-col gap-3">
                    <div className="flex items-baseline justify-between gap-3">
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
                      <span className="text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                        {itemsToShow.length} items
                      </span>
                    </div>

                    {/* Clean Hot / Flavour / Roll-On Waxing Variant Switch */}
                    {subgroup.isWaxingGroup && (
                      <div
                        className="inline-flex p-1 bg-surface-container-highest/80 rounded-full self-start"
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
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'bg-primary text-on-primary shadow-xs'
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

                  <div className="divide-y divide-outline-variant/25">
                    {itemsToShow.map((item) => renderServiceRow(item))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Service Selection Summary Bar (shown when 1+ services are selected) */}
      {selectedItems.length > 0 && (
        <div
          aria-live="polite"
          className="sticky bottom-18 md:bottom-4 z-30 bg-surface-container-lowest border border-primary/35 rounded-2xl shadow-[0_12px_32px_rgba(31,24,25,0.14)] overflow-hidden"
        >
          {trayExpanded && (
            <div className="px-5 py-4 bg-surface-container-low/80 border-b border-outline-variant/30 max-h-52 overflow-y-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Your Selected Salon Services
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setTrayExpanded(false);
                  }}
                  className="text-xs font-semibold text-error hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>
              <ul className="divide-y divide-outline-variant/25">
                {selectedItems.map((item) => (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <span className="text-on-surface">
                      {item.name}
                      {item.qualifier ? ` (${item.qualifier})` : ''}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-semibold text-primary tabular-nums">
                        {item.priceDisplay}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="text-on-surface-variant hover:text-error cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-4">
              <button
                type="button"
                onClick={() => setTrayExpanded((prev) => !prev)}
                className="inline-flex items-center gap-2 text-left cursor-pointer"
              >
                <div>
                  <span className="text-xs text-on-surface-variant block tabular-nums">
                    {selectedItems.length}{' '}
                    {selectedItems.length === 1 ? 'service' : 'services'} selected
                  </span>
                  <span className="font-serif-display text-lg font-bold text-on-surface tabular-nums">
                    {formatInr(estimatedTotal)}
                    {hasOnwardsItem && (
                      <span className="text-xs font-sans font-normal text-on-surface-variant ml-1">
                        onwards
                      </span>
                    )}
                  </span>
                </div>
                {trayExpanded ? (
                  <ChevronDown className="w-4 h-4 text-primary" />
                ) : (
                  <ChevronUp className="w-4 h-4 text-primary" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setTrayExpanded(false);
                }}
                className="sm:hidden text-xs font-medium text-on-surface-variant underline cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <a
                href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappMessage)}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[42px] px-4 py-2 rounded-full bg-secondary-container/75 hover:bg-secondary-container text-on-secondary-fixed text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-secondary" />
                <span>WhatsApp List</span>
              </a>

              <button
                type="button"
                onClick={() => onBookSelectedServices(buildBookingPayload())}
                className="min-h-[42px] flex-1 sm:flex-initial px-5 py-2 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shadow-sm whitespace-nowrap cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book Live Slot</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
