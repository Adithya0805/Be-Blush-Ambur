import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Check, Clock, Sparkles, Layers } from 'lucide-react';
import {
  EnrichedMenuServiceItem,
  QUICK_COMBO_ROUTINES,
  formatEstimatedDuration,
} from '../../data/serviceMenuData';
import { CatalogServiceRecord, usePublishedServicesCatalog } from '../../lib/servicesCatalog';
import { LUXURY_EASE } from '../EditorialMotion';

export type DiscoveryMode = 'booklet' | 'all' | 'regulars' | 'under500' | 'effective' | 'combos';

interface SmartDiscoveryViewsProps {
  mode: Exclude<DiscoveryMode, 'booklet' | 'all'>;
  selectedIds: string[];
  onToggleItem: (id: string) => void;
  onToggleCombo: (serviceIds: string[], isAllSelected: boolean) => void;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const SmartDiscoveryViews: React.FC<SmartDiscoveryViewsProps> = ({
  mode,
  selectedIds,
  onToggleItem,
  onToggleCombo,
}) => {
  const [under500Tier, setUnder500Tier] = useState<'all' | 'under200' | '201to500'>('all');
  const publishedServices = usePublishedServicesCatalog();
  const serviceById = React.useMemo(
    () => new Map(publishedServices.map((s) => [s.id, s])),
    [publishedServices]
  );

  if (mode === 'combos') {
    return (
      <motion.div
        key="combos"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: LUXURY_EASE }}
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-[0.15em] text-tertiary font-semibold mb-1">
              One-Tap Salon Routines
            </p>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface">
              Curated Everyday &amp; Event Combos
            </h3>
            <p className="text-sm text-on-surface-variant mt-1">
              Every combo adds the exact catalog services to your Booking Bag at regular studio
              rates—you can freely customize any item inside your bag.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {QUICK_COMBO_ROUTINES.map((combo, idx) => {
            const items = combo.serviceIds
              .map((id) => serviceById.get(id))
              .filter((x): x is CatalogServiceRecord => Boolean(x));
            const totalPrice = items.reduce((sum, item) => sum + item.price, 0);
            const totalMinutes = items.reduce((sum, item) => sum + item.estimatedMinutes, 0);
            const isAllSelected =
              items.length > 0 && items.every((item) => selectedIds.includes(item.id));

            return (
              <motion.article
                key={combo.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                transition={{
                  duration: 0.38,
                  delay: idx * 0.05,
                  ease: LUXURY_EASE,
                }}
                className={`rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                  isAllSelected
                    ? 'bg-surface-container-lowest border-[#d6ad45] shadow-sm'
                    : 'bg-surface-container-lowest border-outline-variant/60 hover:border-[#d6ad45]'
                }`}
              >
                <div className="bg-[#003b35] text-[#f8f5ec] px-5 py-4 border-b border-[#d6ad45]/25">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#d6ad45] font-semibold uppercase tracking-[0.14em] mb-1">
                    <span>{combo.badge}</span>
                    <span className="tabular-nums text-[#b7c7b5] normal-case tracking-normal font-medium inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#d6ad45]" />
                      {formatEstimatedDuration(totalMinutes)}
                    </span>
                  </div>
                  <h4 className="font-serif-display text-xl font-semibold text-white">
                    {combo.title}
                  </h4>
                  <p className="text-xs text-[#f8f5ec]/80 mt-1 leading-relaxed">
                    {combo.subtitle}
                  </p>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <ul className="divide-y divide-outline-variant/30">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <span className="text-on-surface">
                          {item.name}
                          {item.qualifier ? ` (${item.qualifier})` : ''}
                        </span>
                        <span className="font-semibold text-primary tabular-nums shrink-0">
                          {item.priceDisplay}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-4 border-t border-outline-variant/45 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-on-surface-variant block">
                        Exact Menu Total
                      </span>
                      <span className="font-serif-display text-2xl font-bold text-primary tabular-nums">
                        {formatInr(totalPrice)}
                      </span>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onToggleCombo(combo.serviceIds, isAllSelected)}
                      className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                        isAllSelected
                          ? 'bg-[#003b35] text-[#d6ad45]'
                          : 'bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35]'
                      }`}
                    >
                      {isAllSelected ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Routine Added</span>
                        </>
                      ) : (
                        <>
                          <Layers className="w-4 h-4" />
                          <span>Add All ({items.length})</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </motion.div>
    );
  }

  // Filter items for Regulars, Under ₹500, or Effective Glow
  let title = '';
  let kicker = '';
  let subtitle = '';
  let items: EnrichedMenuServiceItem[] = [];

  if (mode === 'regulars') {
    kicker = 'Simple Everyday Grooming';
    title = 'Regularly Booked Salon Essentials';
    subtitle =
      'Our most frequent, straightforward Ambur services—quick threading, hygienic waxing, neat cuts, blow-dry, and everyday care.';
    items = publishedServices.filter((item) => item.isRegularEssential).sort(
      (a, b) => a.price - b.price
    );
  } else if (mode === 'under500') {
    kicker = 'Budget-Friendly Care · ₹30 to ₹500';
    title = 'Simple & Effective Services Under ₹500';
    subtitle =
      'Transparent, pocket-friendly treatments across threading, de-tan, waxing, hair cuts, spa massages, and nail grooming.';
    items = publishedServices.filter((item) => {
      if (item.price > 500) return false;
      if (under500Tier === 'under200') return item.price <= 200;
      if (under500Tier === '201to500') return item.price > 200;
      return true;
    }).sort((a, b) => a.price - b.price);
  } else {
    kicker = 'Visible Results · High Value';
    title = 'Most Effective Glow & Care Treatments';
    subtitle =
      'Customer-favourite de-tan, clean-ups, nourishing hair spa, hot oil head massage, and glow facials that deliver clear results.';
    items = publishedServices.filter((item) => item.isEffectivePick).sort(
      (a, b) => a.price - b.price
    );
  }

  return (
    <motion.div
      key={`${mode}-${under500Tier}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: LUXURY_EASE }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.15em] text-tertiary font-semibold mb-1 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#9e781f]" />
            <span>{kicker}</span>
          </p>
          <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface">
            {title}
          </h3>
          <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>
        </div>

        {mode === 'under500' && (
          <div
            className="inline-flex p-1 rounded-full bg-surface-container-lowest border border-outline-variant/60 self-start md:self-auto"
            role="tablist"
            aria-label="Under 500 price range filter"
          >
            {[
              { id: 'all', label: 'All ≤ ₹500' },
              { id: 'under200', label: '₹30 – ₹200' },
              { id: '201to500', label: '₹201 – ₹500' },
            ].map((tier) => {
              const active = under500Tier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setUnder500Tier(tier.id as typeof under500Tier)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#003b35] text-[#d6ad45]'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item, idx) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{
                duration: 0.34,
                delay: Math.min(idx * 0.03, 0.24),
                ease: LUXURY_EASE,
              }}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                isSelected
                  ? 'bg-[#f7eccd]/45 border-[#d6ad45]'
                  : 'bg-surface-container-lowest border-outline-variant/55 hover:border-[#d6ad45]'
              }`}
            >
              <div>
                <p className="text-xs text-on-surface-variant mb-1.5 tabular-nums">
                  <span className="font-medium text-secondary">{item.categoryLabel}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Est. {item.estimatedMinutes} mins</span>
                  {item.qualifier && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{item.qualifier}</span>
                    </>
                  )}
                </p>

                <h4 className="font-serif-display text-lg font-semibold text-on-surface leading-snug">
                  {item.name}
                </h4>

                {item.benefitHint && (
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                    {item.benefitHint}
                  </p>
                )}
              </div>

              <div className="pt-3.5 border-t border-outline-variant/40 flex items-center justify-between gap-3">
                <span className="font-serif-display text-xl font-bold text-primary tabular-nums">
                  {item.priceDisplay}
                </span>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onToggleItem(item.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#003b35] text-[#d6ad45]'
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
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
