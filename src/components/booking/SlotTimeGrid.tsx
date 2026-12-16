import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  BellPlus,
  CheckCircle2,
  Clock,
  Link2,
  Lock,
  MoonStar,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  ChairId,
  evaluateConsecutiveStartHour,
  formatHourLabel,
  formatSlotRange,
  getChairLabel,
  isSlotInPast,
  isSlotLockExpired,
  MUHURTHAM_HOURS,
  SALON_HOURS,
  SlotLockRecord,
  WaitlistWindow,
} from '../../lib/bookingService';
import { LUXURY_EASE, LUXURY_SPRING } from '../EditorialMotion';
import {
  formatChairWindowLabel,
  getChairHoursFromSettings,
  useStudioSettings,
} from '../../lib/studioSettings';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';

export type DaylightBand = 'all' | 'muhurtham' | 'morning' | 'afternoon' | 'evening';

interface SlotTimeGridProps {
  lang: PortalLanguage;
  chairId: ChairId;
  selectedDate: string;
  slotLocks: Record<number, SlotLockRecord>;
  loadingSlots: boolean;
  streamError: string;
  requiredSlots: number;
  selectedHour: number | null;
  selectedHours: number[];
  hoveredHours: number[];
  externalBandRequest?: { band: DaylightBand; seq: number } | null;
  onSelectHour: (hour: number) => void;
  onHoverHour: (hour: number | null) => void;
  onJumpToDetails?: () => void;
  onOpenWaitlist?: (preferredWindow: WaitlistWindow) => void;
}

interface BandDef {
  id: Exclude<DaylightBand, 'all'>;
  labelEn: string;
  labelTa: string;
  rangeLabel: string;
  hours: readonly number[];
  icon: React.ComponentType<{ className?: string }>;
  isEarlyBridal?: boolean;
}

const STANDARD_BANDS: BandDef[] = [
  {
    id: 'morning',
    labelEn: 'Morning',
    labelTa: 'காலை',
    rangeLabel: '9 AM – 12 PM',
    hours: [9, 10, 11],
    icon: Sunrise,
  },
  {
    id: 'afternoon',
    labelEn: 'Afternoon',
    labelTa: 'மதியம்',
    rangeLabel: '12 PM – 4 PM',
    hours: [12, 13, 14, 15],
    icon: Sun,
  },
  {
    id: 'evening',
    labelEn: 'Evening',
    labelTa: 'மாலை',
    rangeLabel: '4 PM – 8 PM',
    hours: [16, 17, 18, 19, 20],
    icon: Sunset,
  },
];

const MUHURTHAM_BAND: BandDef = {
  id: 'muhurtham',
  labelEn: 'Muhurtham',
  labelTa: 'முகூர்த்தம்',
  rangeLabel: '4 AM – 8 AM',
  hours: MUHURTHAM_HOURS,
  icon: MoonStar,
  isEarlyBridal: true,
};

export const SlotTimeGrid: React.FC<SlotTimeGridProps> = ({
  lang,
  chairId,
  selectedDate,
  slotLocks,
  loadingSlots,
  streamError,
  requiredSlots,
  selectedHour,
  selectedHours,
  hoveredHours,
  externalBandRequest,
  onSelectHour,
  onHoverHour,
  onJumpToDetails,
  onOpenWaitlist,
}) => {
  const copy = SITE_COPY[lang];
  const studioSettings = useStudioSettings();
  const [activeBand, setActiveBand] = useState<DaylightBand>('all');

  const liveChairHoursSet = useMemo(
    () => new Set(getChairHoursFromSettings(studioSettings, chairId)),
    [studioSettings, chairId]
  );
  const liveOpenHour =
    chairId === 'bridal' ? studioSettings.bridalOpenHour : studioSettings.salonOpenHour;
  const liveCloseHour =
    chairId === 'bridal' ? studioSettings.bridalCloseHour : studioSettings.salonCloseHour;

  const bands = useMemo<BandDef[]>(() => {
    const rawBands = chairId === 'bridal' ? [MUHURTHAM_BAND, ...STANDARD_BANDS] : STANDARD_BANDS;
    return rawBands
      .map((band) => ({
        ...band,
        hours: band.hours.filter((hr) => liveChairHoursSet.has(hr)),
      }))
      .filter((band) => band.hours.length > 0);
  }, [chairId, liveChairHoursSet]);

  // Reset muhurtham tab if switching back to Salon Chair
  useEffect(() => {
    if (chairId !== 'bridal' && activeBand === 'muhurtham') {
      setActiveBand('all');
    }
  }, [chairId, activeBand]);

  // Honor external jump requests (e.g., Smart Next-Open-Slot banner)
  useEffect(() => {
    if (!externalBandRequest) return;
    if (externalBandRequest.band === 'muhurtham' && chairId !== 'bridal') return;
    setActiveBand(externalBandRequest.band);
  }, [externalBandRequest, chairId]);

  const bandOpenCounts = useMemo(() => {
    const counts: Record<DaylightBand, number> = {
      all: 0,
      muhurtham: 0,
      morning: 0,
      afternoon: 0,
      evening: 0,
    };
    for (const band of bands) {
      let open = 0;
      for (const hr of band.hours) {
        const res = evaluateConsecutiveStartHour(
          selectedDate,
          hr,
          requiredSlots,
          slotLocks,
          chairId
        );
        if (res.available && hr + requiredSlots <= liveCloseHour) {
          open += 1;
        }
      }
      counts[band.id] = open;
      counts.all += open;
    }
    return counts;
  }, [bands, selectedDate, requiredSlots, slotLocks, chairId, liveCloseHour]);

  const visibleBands = useMemo(
    () => (activeBand === 'all' ? bands : bands.filter((band) => band.id === activeBand)),
    [bands, activeBand]
  );

  const filterTabs: Array<{ id: DaylightBand; label: string; count: number }> = [
    { id: 'all', label: lang === 'ta' ? 'அனைத்தும்' : 'All', count: bandOpenCounts.all },
    ...(chairId === 'bridal'
      ? [
          {
            id: 'muhurtham' as const,
            label: lang === 'ta' ? 'முகூர்த்தம் 4–8' : 'Muhurtham',
            count: bandOpenCounts.muhurtham,
          },
        ]
      : []),
    { id: 'morning', label: lang === 'ta' ? 'காலை' : 'Morning', count: bandOpenCounts.morning },
    {
      id: 'afternoon',
      label: lang === 'ta' ? 'மதியம்' : 'Afternoon',
      count: bandOpenCounts.afternoon,
    },
    { id: 'evening', label: lang === 'ta' ? 'மாலை' : 'Evening', count: bandOpenCounts.evening },
  ];

  const renderSlotButton = (hour: number, indexInBand: number, isEarlyBridal?: boolean) => {
    const lock = slotLocks[hour];
    const past = isSlotInPast(selectedDate, hour);
    const evalRes = evaluateConsecutiveStartHour(
      selectedDate,
      hour,
      requiredSlots,
      slotLocks,
      chairId
    );
    const fitsLiveClose = hour + requiredSlots <= liveCloseHour;
    const canStartHere = evalRes.available && fitsLiveClose;

    const isStartSelected = selectedHour === hour;
    const selectedOffset = selectedHours.indexOf(hour);
    const isAutoIncluded = selectedOffset > 0;
    const isPartOfSelectedBlock = isStartSelected || isAutoIncluded;

    const hoverOffset = hoveredHours.indexOf(hour);
    const isHoverPreview = !isPartOfSelectedBlock && hoverOffset >= 0 && requiredSlots > 1;

    const isExpiredHold = isSlotLockExpired(lock);
    let statusText = isEarlyBridal
      ? lang === 'ta'
        ? 'முகூர்த்தம் காலி'
        : 'Muhurtham Open'
      : lang === 'ta'
      ? 'காலி'
      : 'Open';
    let statusClass = isEarlyBridal
      ? 'text-[#8c6b1c] font-semibold'
      : 'text-[#003b35] font-semibold';
    if (past) {
      statusText = copy.booking.passed;
      statusClass = 'text-outline';
    } else if (lock?.status === 'held' && !isExpiredHold) {
      statusText = copy.booking.onHold;
      statusClass = 'text-[#8c6b1c] font-semibold';
    } else if (lock?.status === 'confirmed') {
      statusText = copy.booking.booked;
      statusClass = 'text-on-surface-variant font-medium';
    } else if (lock?.status === 'blocked') {
      statusText = copy.booking.studioClosed;
      statusClass = 'text-on-surface-variant font-medium';
    } else if ((!evalRes.available && evalRes.reason === 'exceeds_closing') || !fitsLiveClose) {
      statusText =
        lang === 'ta'
          ? `${formatHourLabel(liveCloseHour)} வரை`
          : `Closes ${formatHourLabel(liveCloseHour)}`;
      statusClass = 'text-on-surface-variant font-medium';
    } else if (!evalRes.available && evalRes.reason === 'blocked_ahead') {
      statusText = `Needs ${requiredSlots} hrs`;
      statusClass = 'text-on-surface-variant font-medium';
    }

    return (
      <motion.button
        key={`${chairId}-${hour}`}
        type="button"
        disabled={!canStartHere}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.26,
          delay: Math.min(indexInBand * 0.025, 0.14),
          ease: LUXURY_EASE,
        }}
        whileHover={canStartHere ? { y: -2.5 } : undefined}
        whileTap={canStartHere ? { scale: 0.97 } : undefined}
        onMouseEnter={() => {
          if (canStartHere) onHoverHour(hour);
          else onHoverHour(null);
        }}
        onFocus={() => {
          if (canStartHere) onHoverHour(hour);
        }}
        onBlur={() => onHoverHour(null)}
        onClick={() => {
          if (!canStartHere) return;
          onSelectHour(hour);
        }}
        aria-pressed={isPartOfSelectedBlock}
        className={`group relative overflow-hidden p-3.5 sm:p-4 border text-left transition-colors duration-200 tabular-nums flex flex-col justify-between min-h-[90px] sm:min-h-[96px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ad45] ${
          isStartSelected
            ? 'bg-[#002823] text-white border-[#d6ad45] shadow-[0_14px_28px_-14px_rgba(0,40,35,0.65)] cursor-pointer'
            : isAutoIncluded
            ? 'bg-[#003b35] text-[#f8f5ec] border-[#d6ad45]/80 shadow-[0_12px_24px_-14px_rgba(0,59,53,0.55)]' +
              (canStartHere ? ' cursor-pointer' : ' cursor-default')
            : isHoverPreview
            ? 'bg-[#f7eccd]/80 border-[#d6ad45] text-[#002823] shadow-[0_8px_18px_-12px_rgba(140,107,28,0.45)] cursor-pointer'
            : canStartHere
            ? isEarlyBridal
              ? 'bg-[#fbf6e9] hover:bg-white border-[#d6ad45]/50 hover:border-[#003b35] text-on-surface cursor-pointer'
              : 'bg-[#FAF7F4] hover:bg-white border-outline-variant/55 hover:border-[#003b35]/80 text-on-surface cursor-pointer'
            : 'bg-[#FAF7F4]/45 border-outline-variant/30 text-on-surface-variant/60 cursor-not-allowed'
        }`}
      >
        {isPartOfSelectedBlock && (
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.34, ease: LUXURY_EASE }}
            style={{ transformOrigin: '0% 50%' }}
            className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#d6ad45] via-[#f4dc94] to-[#d6ad45]"
          />
        )}

        <div className="flex items-start justify-between gap-1.5 relative z-10">
          <div>
            <span
              className={`block text-[15px] sm:text-base font-semibold tracking-tight leading-none ${
                isPartOfSelectedBlock ? 'text-white' : ''
              }`}
            >
              {formatHourLabel(hour)}
            </span>
            <span
              className={`block text-[11px] mt-1 ${
                isPartOfSelectedBlock
                  ? 'text-[#f8f5ec]/72'
                  : isHoverPreview
                  ? 'text-[#002823]/75'
                  : 'text-on-surface-variant/80'
              }`}
            >
              to {formatHourLabel(hour + 1)}
            </span>
          </div>

          {isStartSelected ? (
            <motion.span
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={LUXURY_SPRING}
              className="w-6 h-6 bg-[#d6ad45] text-[#002823] flex items-center justify-center shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </motion.span>
          ) : isAutoIncluded ? (
            <motion.span
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={LUXURY_SPRING}
              className="w-6 h-6 bg-[#d6ad45]/20 border border-[#d6ad45]/60 text-[#e6c770] flex items-center justify-center shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" />
            </motion.span>
          ) : isHoverPreview && hoverOffset > 0 ? (
            <Link2 className="w-4 h-4 text-[#8c6b1c] shrink-0 mt-0.5" />
          ) : !canStartHere && !past ? (
            <Lock className="w-3.5 h-3.5 opacity-50 shrink-0 mt-0.5" />
          ) : (
            <span
              aria-hidden="true"
              className={`w-5 h-5 border transition-colors shrink-0 ${
                isEarlyBridal
                  ? 'border-[#d6ad45]/70 group-hover:border-[#003b35] group-hover:bg-[#003b35]/5'
                  : 'border-outline-variant/65 group-hover:border-[#003b35] group-hover:bg-[#003b35]/5'
              }`}
            />
          )}
        </div>

        <div className="mt-3 pt-2 border-t border-current/10 flex items-center justify-between gap-1 text-[11px] relative z-10">
          <span
            className={
              isStartSelected || isAutoIncluded
                ? 'text-[#e6c770] font-semibold tracking-[0.04em]'
                : isHoverPreview
                ? 'text-[#002823] font-semibold'
                : statusClass
            }
          >
            {isStartSelected
              ? requiredSlots > 1
                ? `${copy.booking.startHourBadge} · 1/${requiredSlots}`
                : copy.booking.selected
              : isAutoIncluded
              ? `${copy.booking.autoLinkedBadge} · ${selectedOffset + 1}/${requiredSlots}`
              : isHoverPreview && hoverOffset > 0
              ? `Auto +${hoverOffset + 1}/${requiredSlots}`
              : statusText}
          </span>
        </div>
      </motion.button>
    );
  };

  const chairLabel = getChairLabel(chairId, lang);

  return (
    <div className="bg-white border border-outline-variant/50 p-5 sm:p-7 shadow-[0_20px_50px_-34px_rgba(0,40,35,0.12)]">
      {/* Header + Daylight Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-outline-variant/40">
        <div>
          <span className="block text-[11px] uppercase tracking-[0.2em] text-[#8c6b1c] font-semibold mb-1">
            03 · {chairLabel} · {formatChairWindowLabel(liveOpenHour, liveCloseHour)}
          </span>
          <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-on-surface leading-tight">
            {copy.booking.selectSlotPrompt}
          </h2>
          <p className="text-xs text-on-surface-variant mt-1">
            {chairId === 'bridal'
              ? lang === 'ta'
                ? `மணப்பெண் முகூர்த்தத்திற்காக ${formatHourLabel(liveOpenHour)} – ${formatHourLabel(liveCloseHour)} நேரங்கள் திறக்கப்பட்டுள்ளன.`
                : `Bridal Suite hours ${formatChairWindowLabel(liveOpenHour, liveCloseHour)} (Muhurtham early slots included).`
              : requiredSlots > 1
              ? `Tap any open start hour to auto-link ${requiredSlots} back-to-back hours · ${formatChairWindowLabel(liveOpenHour, liveCloseHour)}`
              : `${formatChairWindowLabel(liveOpenHour, liveCloseHour)} · Instant live Salon Chair availability`}
          </p>
        </div>

        {/* Interactive Daylight Filter Segmented Control */}
        <div
          role="tablist"
          aria-label="Filter slots by time of day"
          className="flex items-center gap-1 p-1 bg-[#FAF7F4] border border-outline-variant/55 overflow-x-auto no-scrollbar self-start sm:self-auto max-w-full"
        >
          {filterTabs.map((tab) => {
            const active = activeBand === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveBand(tab.id)}
                className={`relative min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  active ? 'text-white' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="slot-daylight-tab"
                    transition={LUXURY_SPRING}
                    className="absolute inset-0 bg-[#003b35]"
                  />
                )}
                <span className="relative z-10">
                  {tab.label}{' '}
                  <span className={active ? 'text-[#e6c770]' : 'text-on-surface-variant/75'}>
                    ({tab.count})
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet Unboxed Legend */}
      <div className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[#003b35] font-semibold">
            {lang === 'ta' ? 'காலி' : 'Open'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#8c6b1c] font-semibold">{copy.booking.onHold}</span>
          <span aria-hidden="true">·</span>
          <span>{copy.booking.booked}</span>
        </div>
        <span className="tabular-nums text-[11px]">
          {bandOpenCounts.all}{' '}
          {requiredSlots > 1
            ? `${requiredSlots}-hr open blocks`
            : lang === 'ta'
            ? 'ஸ்லாட்கள் உள்ளன'
            : 'open slots'}
        </span>
      </div>

      {streamError && (
        <div
          role="alert"
          className="mb-4 p-3.5 bg-error-container text-error text-xs flex items-center gap-2 border border-error/25"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{streamError}</span>
        </div>
      )}

      {loadingSlots ? (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1"
          aria-label="Loading live studio slots"
        >
          {SALON_HOURS.slice(0, 9).map((hr) => (
            <div
              key={hr}
              className="h-[92px] bg-[#FAF7F4] animate-pulse border border-outline-variant/40"
            />
          ))}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${chairId}-${selectedDate}-${activeBand}-${requiredSlots}`}
            initial={{ opacity: 0.4, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            onMouseLeave={() => onHoverHour(null)}
            className="space-y-6 pt-1"
          >
            {visibleBands.map((band) => {
              const Icon = band.icon;
              return (
                <div key={band.id}>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-on-surface">
                      <Icon className="w-3.5 h-3.5 text-[#8c6b1c]" />
                      <span>{lang === 'ta' ? band.labelTa : band.labelEn}</span>
                      <span aria-hidden="true" className="text-outline-variant">
                        ·
                      </span>
                      <span className="font-normal text-on-surface-variant tabular-nums">
                        {band.rangeLabel}
                      </span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant tabular-nums">
                      {bandOpenCounts[band.id]} {lang === 'ta' ? 'காலி' : 'open'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                    {band.hours.map((hour, idx) =>
                      renderSlotButton(hour, idx, band.isEarlyBridal)
                    )}
                  </div>
                </div>
              );
            })}

            {bandOpenCounts[activeBand] === 0 && (
              <div className="p-5 sm:p-6 bg-[#FAF7F4] border border-[#d6ad45]/55 text-center space-y-3">
                <p className="font-editorial text-xl font-medium text-on-surface">
                  {activeBand !== 'all'
                    ? lang === 'ta'
                      ? 'இந்த நேரப் பகுதியில் காலியான ஸ்லாட்கள் இல்லை.'
                      : 'No open slots remain in this time window.'
                    : lang === 'ta'
                    ? 'இந்த தேதியில் அனைத்து நேரங்களும் நிரம்பிவிட்டன.'
                    : 'This date is fully booked for your selected duration.'}
                </p>
                <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
                  {activeBand !== 'all' && bandOpenCounts.all > 0
                    ? 'Switch to All hours to view other openings today, or join our Priority Waitlist for this exact window.'
                    : 'Join our Priority Waitlist and our Ambur desk will message you on WhatsApp the moment a cancellation opens.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {activeBand !== 'all' && bandOpenCounts.all > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveBand('all')}
                      className="min-h-[42px] px-4 py-2 bg-white border border-outline-variant/70 hover:border-[#003b35] text-xs font-semibold text-on-surface cursor-pointer transition-colors"
                    >
                      View All Open Hours ({bandOpenCounts.all})
                    </button>
                  )}
                  {onOpenWaitlist && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenWaitlist(activeBand === 'all' ? 'any' : activeBand)
                      }
                      className="min-h-[42px] px-5 py-2 bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <BellPlus className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ta' ? 'வெயிட்லிஸ்டில் சேரவும்' : 'Join Priority Waitlist'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Animated Live Window Selection Ribbon */}
      <AnimatePresence>
        {selectedHour !== null && (
          <motion.div
            key={`selected-window-${chairId}-${selectedHour}-${requiredSlots}`}
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="mt-6 px-4 sm:px-5 py-4 bg-[#002823] text-[#f8f5ec] border border-[#d6ad45]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3 tabular-nums"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#d6ad45]/15 border border-[#d6ad45]/50 text-[#e6c770] flex items-center justify-center shrink-0">
                {requiredSlots > 1 ? (
                  <Link2 className="w-4 h-4" />
                ) : (
                  <Clock className="w-4 h-4" />
                )}
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#e6c770] font-semibold">
                  {chairLabel} ·{' '}
                  {selectedHour < 9
                    ? 'Early Muhurtham Window'
                    : requiredSlots > 1
                    ? `${requiredSlots} Consecutive Hours Linked`
                    : '1-Hour Window Selected'}
                </span>
                <span className="block text-sm sm:text-base font-semibold text-white mt-0.5">
                  {formatSlotRange(selectedHour, requiredSlots)}
                </span>
              </div>
            </div>

            {onJumpToDetails && (
              <button
                type="button"
                onClick={onJumpToDetails}
                className="lg:hidden min-h-[40px] px-4 py-2 bg-[#d6ad45] text-[#002823] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'ta' ? 'விவரங்களை உள்ளிடவும்' : 'Enter Details'}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
