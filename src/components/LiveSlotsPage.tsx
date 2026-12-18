import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MessageCircle,
  Plus,
  RotateCw,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { EnrichedMenuServiceItem } from '../data/serviceMenuData';
import {
  DEFAULT_SERVICE_TA_NAMES,
  formatServicePriceLocalized,
  getInitialPublicServicesSync,
  getLocalizedServiceName,
  useHiddenServiceIds,
  usePublishedServicesCatalog,
} from '../lib/servicesCatalog';
import {
  findHolidayForDate,
  formatChairWindowLabel,
  getActivePrimaryOffer,
  getChairHoursFromSettings,
  getLocalizedHolidayLabel,
  getLocalizedOfferCopy,
  toTelHref,
  useStudioSettings,
} from '../lib/studioSettings';
import { QuotaFallbackNotice } from './booking/QuotaFallbackNotice';
import type { SelectedMenuPayload } from './SalonRateCard';
import { LanguageSwitcher } from './LanguageSwitcher';
import { BeBlushOfficialLogo } from './BeBlushOfficialLogo';
import { LUXURY_EASE, LUXURY_SPRING } from './EditorialMotion';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';
import { BookingConfirmationPass } from './booking/BookingConfirmationPass';
import { MyBookingModal } from './booking/MyBookingModal';
import { WaitlistCard } from './booking/WaitlistCard';
import { StudioServicePicker } from './booking/StudioServicePicker';
import { CompactDatePicker } from './booking/CompactDatePicker';
import {
  BookingRecord,
  calculateRequiredSlots,
  ChairId,
  createEmptyDualChairLocks,
  createSlotHold,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  formatDurationCompact,
  formatHourLabel,
  formatPrettyDate,
  formatSlotRange,
  getConsecutiveHours,
  getTodayDateString,
  getUpcomingDates,
  isBridalServiceSelection,
  isSlotInPast,
  subscribeDateSlotLocksByChair,
  validateBookingDurationMinutes,
  WaitlistWindow,
} from '../lib/bookingService';

interface LiveSlotsPageProps {
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  preselectedServiceId?: string;
  preselectedNotes?: string;
  preselectedBag?: SelectedMenuPayload | null;
  onClearBagSelection?: () => void;
  bagServiceIds?: string[];
  onToggleBagItem?: (serviceId: string) => void;
  onClearBag?: () => void;
  onOpenBag?: () => void;
  focusStep3Tick?: number;
  onOpenAdmin: () => void;
  onBackHome?: () => void;
  onOpenServices?: () => void;
}

type BookingModeTab = 'studio' | 'events';
type EventServicePlace = 'studio' | 'venue';

interface BridalServiceOption {
  id: string;
  name: string;
  taName: string;
  chairId: ChairId;
  priceLabel: string;
  estimatedMinutes: number;
}

const BRIDAL_OPTION_DB_SERVICE_MAP: Record<string, string> = {
  'hd-bridal': 'mk-hd',
  'muhurtham-bridal': 'mk-dewy',
  'reception-glam': 'mk-goddess',
  'party-event-look': 'mk-party',
};

function resolveBridalDbServiceId(eventId: string): string {
  return BRIDAL_OPTION_DB_SERVICE_MAP[eventId] || eventId || 'mk-hd';
}

const BRIDAL_OPTIONS: BridalServiceOption[] = [
  {
    id: 'hd-bridal',
    name: 'HD & Airbrush Bridal Makeup',
    taName: 'HD & ஏர்பிரஷ் மணப்பெண் ஒப்பனை',
    chairId: 'bridal',
    priceLabel: '₹10,000+',
    estimatedMinutes: 180,
  },
  {
    id: 'muhurtham-bridal',
    name: 'Muhurtham Silk Saree Bridal',
    taName: 'முகூர்த்த பட்டுப் புடவை மணப்பெண்',
    chairId: 'bridal',
    priceLabel: '₹25,000',
    estimatedMinutes: 210,
  },
  {
    id: 'reception-glam',
    name: 'Reception & Engagement Glam',
    taName: 'வரவேற்பு & நிச்சயதார்த்த ஒப்பனை',
    chairId: 'bridal',
    priceLabel: '₹15,000+',
    estimatedMinutes: 180,
  },
  {
    id: 'party-event-look',
    name: 'Party Makeover & Saree Draping',
    taName: 'பார்ட்டி மேக்கப் & புடவை உடுத்தல்',
    chairId: 'bridal',
    priceLabel: '₹3,000+',
    estimatedMinutes: 90,
  },
];

const BRIDAL_OPTION_LINKS: Record<string, string> = {
  'hd-bridal': 'mk-hd',
  'muhurtham-bridal': 'mk-dewy',
  'reception-glam': 'mk-goddess',
  'party-event-look': 'mk-party',
};

const ACADEMY_WHATSAPP_MESSAGE =
  'Hi BE BLUSH Ambur! I would like to enquire about BE BLUSH Beauty Academy courses, syllabus, fees, and upcoming batch dates.';

function resolveInitialSelection(
  preselectedServiceId?: string,
  services: EnrichedMenuServiceItem[] = getInitialPublicServicesSync()
): {
  mode: BookingModeTab;
  chairId: ChairId;
  studioIds: string[];
  eventId: string | null;
} {
  if (!preselectedServiceId) {
    return { mode: 'studio', chairId: 'salon', studioIds: [], eventId: null };
  }

  const raw = preselectedServiceId.trim();
  const lower = raw.toLowerCase();

  // 1. Direct bridal package ID match
  const bridalMatch = BRIDAL_OPTIONS.find(
    (o) => o.id === raw || o.name.toLowerCase() === lower
  );
  if (bridalMatch) {
    return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: bridalMatch.id };
  }

  // 2. Direct catalog ID match
  const exactMenuItem = services.find((item) => item.id === raw);
  if (exactMenuItem) {
    if (exactMenuItem.categoryId === 'makeup' && exactMenuItem.price >= 5000) {
      const mappedEvent =
        lower.includes('airbrush') || lower.includes('muhurtham') || lower.includes('dewy')
          ? 'muhurtham-bridal'
          : 'hd-bridal';
      return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: mappedEvent };
    }
    return { mode: 'studio', chairId: 'salon', studioIds: [exactMenuItem.id], eventId: null };
  }

  // 3. Common shorthand aliases & friendly names from ?service= query parameter
  if (lower === 'hydrafacial' || lower.includes('hydra facial') || lower.includes('hydra glow')) {
    const hydra =
      services.find((i) => i.id === 'sk-hydra-facial') ||
      services.find((i) => i.name.toLowerCase().includes('hydra'));
    if (hydra) return { mode: 'studio', chairId: 'salon', studioIds: [hydra.id], eventId: null };
  }
  if (lower === 'keratin' || lower.includes('keratin')) {
    const ker =
      services.find((i) => i.id === 'ht-keratin') ||
      services.find((i) => i.name.toLowerCase().includes('keratin'));
    if (ker) return { mode: 'studio', chairId: 'salon', studioIds: [ker.id], eventId: null };
  }
  if (lower.includes('pre-bridal') || lower.includes('pre bridal')) {
    const glow =
      services.find((i) => i.id === 'sk-korean-glass') ||
      services.find((i) => i.id === 'sk-gold-facial') ||
      services.find((i) => i.categoryId === 'skincare');
    if (glow) return { mode: 'studio', chairId: 'salon', studioIds: [glow.id], eventId: null };
  }
  if (lower.includes('pre-pleat') || lower.includes('saree')) {
    const saree =
      services.find((i) => i.id === 'sr-prepleating') ||
      services.find((i) => i.id === 'sr-draping');
    if (saree) return { mode: 'studio', chairId: 'salon', studioIds: [saree.id], eventId: null };
  }
  if (lower.includes('airbrush') || lower.includes('muhurtham')) {
    return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: 'muhurtham-bridal' };
  }
  if (lower.includes('reception') || lower.includes('engagement')) {
    return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: 'reception-glam' };
  }
  if (lower.includes('bridal') || lower.includes('makeup')) {
    return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: 'hd-bridal' };
  }

  // 4. Case-insensitive name match across all studio services
  const nameMatch =
    services.find((item) => item.name.toLowerCase() === lower) ||
    services.find((item) => item.name.toLowerCase().includes(lower));
  if (nameMatch) {
    return { mode: 'studio', chairId: 'salon', studioIds: [nameMatch.id], eventId: null };
  }

  return { mode: 'studio', chairId: 'salon', studioIds: [], eventId: null };
}

export const LiveSlotsPage: React.FC<LiveSlotsPageProps> = ({
  lang,
  onChangeLang,
  preselectedServiceId,
  preselectedNotes,
  preselectedBag,
  onClearBagSelection,
  bagServiceIds,
  onToggleBagItem,
  onClearBag,
  onOpenBag,
  focusStep3Tick = 0,
  onBackHome,
  onOpenServices,
}) => {
  const copy = SITE_COPY[lang];
  const studioSettings = useStudioSettings();
  const publishedServices = usePublishedServicesCatalog();
  const hiddenServiceIds = useHiddenServiceIds();
  const activeOffer = getActivePrimaryOffer(studioSettings);
  const activeOfferCopy = activeOffer ? getLocalizedOfferCopy(activeOffer, lang) : null;
  const { chromeVisible } = useScrollChromeVisibility();
  const todayStr = getTodayDateString();
  const upcomingDays = useMemo(() => getUpcomingDates(7), []);
  const tomorrowStr = upcomingDays[1]?.dateStr ?? todayStr;

  const serviceCardRef = useRef<HTMLDivElement>(null);
  const slotCardRef = useRef<HTMLDivElement>(null);
  const detailsCardRef = useRef<HTMLDivElement>(null);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dualLocks, setDualLocks] = useState<DualChairDateLocks>(createEmptyDualChairLocks());
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string>('');
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  const initialSelection = useMemo(
    () => resolveInitialSelection(preselectedServiceId, publishedServices),
    [preselectedServiceId, publishedServices]
  );

  const [selectedStudioIds, setSelectedStudioIds] = useState<string[]>(initialSelection.studioIds);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(initialSelection.eventId);
  const [bookingModeTab, setBookingModeTab] = useState<BookingModeTab>(() => {
    if (preselectedBag && isBridalServiceSelection('', preselectedBag.summaryTitle)) {
      return 'events';
    }
    return initialSelection.mode;
  });
  const [useBagMode, setUseBagMode] = useState<boolean>(Boolean(preselectedBag));

  const [activeChair, setActiveChair] = useState<ChairId>(() => {
    if (preselectedBag && isBridalServiceSelection('', preselectedBag.summaryTitle)) {
      return 'bridal';
    }
    return initialSelection.chairId;
  });

  const [eventPlace, setEventPlace] = useState<EventServicePlace>('studio');
  const [eventAddress, setEventAddress] = useState<string>('');

  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>(preselectedNotes || '');
  const [showNoteField, setShowNoteField] = useState<boolean>(Boolean(preselectedNotes?.trim()));

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [confirmedTicket, setConfirmedTicket] = useState<BookingRecord | null>(null);

  const [manageModalOpen, setManageModalOpen] = useState<boolean>(false);
  const [managePrefill, setManagePrefill] = useState<{ ref: string; phone: string }>({
    ref: '',
    phone: '',
  });
  const [waitlistOpen, setWaitlistOpen] = useState<boolean>(false);
  const waitlistWindow: WaitlistWindow = 'any';

  const lastPreselectRef = useRef<string | undefined>(undefined);
  const latestPublishedRef = useRef(publishedServices);
  latestPublishedRef.current = publishedServices;

  useEffect(() => {
    if (lastPreselectRef.current === preselectedServiceId) return;
    lastPreselectRef.current = preselectedServiceId;
    const resolved = resolveInitialSelection(preselectedServiceId, latestPublishedRef.current);
    setBookingModeTab(resolved.mode);
    setActiveChair(resolved.chairId);
    setSelectedStudioIds(resolved.studioIds);
    setSelectedEventId(resolved.eventId);
  }, [preselectedServiceId]);

  useEffect(() => {
    const validIds = new Set(publishedServices.map((s) => s.id));
    setSelectedStudioIds((prev) => {
      const next = prev.filter((id) => validIds.has(id) && !hiddenServiceIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [publishedServices, hiddenServiceIds]);

  useEffect(() => {
    if (preselectedNotes !== undefined) {
      setNotes(preselectedNotes);
      if (preselectedNotes.trim()) setShowNoteField(true);
    }
  }, [preselectedNotes]);

  useEffect(() => {
    setUseBagMode(Boolean(preselectedBag));
    if (preselectedBag && isBridalServiceSelection('', preselectedBag.summaryTitle)) {
      setBookingModeTab('events');
      setActiveChair('bridal');
    }
  }, [preselectedBag]);

  const menuLookup = useMemo(() => {
    const map = new Map<string, EnrichedMenuServiceItem>();
    for (const item of publishedServices) {
      map.set(item.id, item);
    }
    return map;
  }, [publishedServices]);

  // Prune any bridal option removed/hidden in Admin
  useEffect(() => {
    const validBridalIds = new Set(
      BRIDAL_OPTIONS.filter((opt) => {
        const linkedId = BRIDAL_OPTION_LINKS[opt.id];
        return !hiddenServiceIds.has(opt.id) && (!linkedId || !hiddenServiceIds.has(linkedId));
      }).map((o) => o.id)
    );
    for (const s of publishedServices) {
      if (s.categoryId === 'makeup' && s.price >= 2500) validBridalIds.add(s.id);
    }
    setSelectedEventId((prev) => (prev && !validBridalIds.has(prev) ? null : prev));
  }, [hiddenServiceIds, publishedServices]);

  const bridalOptions = useMemo(() => {
    const mapped = BRIDAL_OPTIONS.filter((opt) => {
      const linkedId = BRIDAL_OPTION_LINKS[opt.id];
      return !hiddenServiceIds.has(opt.id) && (!linkedId || !hiddenServiceIds.has(linkedId));
    }).map((opt) => {
      const linkedId = BRIDAL_OPTION_LINKS[opt.id];
      const liveSvc = menuLookup.get(opt.id) || (linkedId ? menuLookup.get(linkedId) : undefined);
      if (!liveSvc) return opt;
      return {
        ...opt,
        name: liveSvc.name,
        taName: liveSvc.nameTa || DEFAULT_SERVICE_TA_NAMES[liveSvc.id] || opt.taName,
        priceLabel: formatServicePriceLocalized(liveSvc.price, Boolean(liveSvc.isOnwards), lang),
        estimatedMinutes: liveSvc.estimatedMinutes,
      };
    });

    const coveredIds = new Set([
      ...BRIDAL_OPTIONS.map((o) => o.id),
      ...Object.values(BRIDAL_OPTION_LINKS),
      'mk-kids',
      'mk-classic',
      'mk-glassy',
      'mk-signature',
      'mk-nomakeup',
      'mk-celebrity',
      'mk-airbrush',
    ]);
    const customBridal = publishedServices
      .filter((s) => s.categoryId === 'makeup' && s.price >= 2500 && !coveredIds.has(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        taName: getLocalizedServiceName(s, 'ta'),
        chairId: 'bridal' as ChairId,
        priceLabel: formatServicePriceLocalized(s.price, Boolean(s.isOnwards), lang),
        estimatedMinutes: s.estimatedMinutes,
      }));
    return [...mapped, ...customBridal];
  }, [hiddenServiceIds, lang, menuLookup, publishedServices]);

  const activeBag = useBagMode && preselectedBag ? preselectedBag : null;
  const effectiveStudioIds = bagServiceIds ?? selectedStudioIds;
  const selectedStudioItems = useMemo(
    () =>
      effectiveStudioIds
        .map((id) => menuLookup.get(id))
        .filter((item): item is EnrichedMenuServiceItem => Boolean(item)),
    [effectiveStudioIds, menuLookup]
  );
  const selectedEventOption = useMemo(
    () => bridalOptions.find((opt) => opt.id === selectedEventId) ?? null,
    [bridalOptions, selectedEventId]
  );

  const isBridalFlow =
    bookingModeTab === 'events' ||
    activeChair === 'bridal' ||
    Boolean(activeBag && isBridalServiceSelection('', activeBag.summaryTitle));

  const hasServiceSelection = Boolean(
    activeBag ||
      (bookingModeTab === 'studio' ? selectedStudioItems.length > 0 : selectedEventOption !== null)
  );

  const studioSummary = useMemo(() => {
    if (selectedStudioItems.length === 0) {
      return {
        serviceId: 'studio-visit',
        name: lang === 'ta' ? 'சேவையைத் தேர்ந்தெடுக்கவும்' : 'No service selected yet',
        priceLabel: '—',
        estimatedMinutes: 60,
        itemsNote: '',
      };
    }
    const totalPrice = selectedStudioItems.reduce((sum, item) => sum + item.price, 0);
    const totalMins = selectedStudioItems.reduce((sum, item) => sum + item.estimatedMinutes, 0);
    const hasOnwards = selectedStudioItems.some((item) => item.isOnwards);
    const first = selectedStudioItems[0];
    const firstName = getLocalizedServiceName(first, lang);
    const name =
      selectedStudioItems.length === 1
        ? firstName
        : `${firstName} + ${selectedStudioItems.length - 1} ${lang === 'ta' ? 'மேலும்' : 'more'}`;
    return {
      serviceId: first.id,
      name: name.slice(0, 80),
      priceLabel: `${`₹${totalPrice.toLocaleString('en-IN')}`}${hasOnwards ? (lang === 'ta' ? ' முதல்' : '+') : ''}`,
      estimatedMinutes: Math.min(480, Math.max(15, totalMins)),
      itemsNote:
        selectedStudioItems.length > 1
          ? `Services: ${selectedStudioItems.map((i) => i.name).join(', ')}`
          : '',
    };
  }, [selectedStudioItems, lang]);

  const usingBagItems = Boolean(bagServiceIds && bagServiceIds.length > 0 && selectedStudioItems.length > 0);

  const activeServiceIds = useMemo(() => {
    if (activeBag?.serviceIds && activeBag.serviceIds.length > 0) {
      return activeBag.serviceIds;
    }
    if ((usingBagItems || bookingModeTab === 'studio') && selectedStudioItems.length > 0) {
      return selectedStudioItems.map((i) => i.id);
    }
    return undefined;
  }, [activeBag, usingBagItems, bookingModeTab, selectedStudioItems]);

  const activeServiceId = activeBag
    ? activeBag.primaryServiceId
    : usingBagItems || bookingModeTab === 'studio'
    ? studioSummary.serviceId
    : resolveBridalDbServiceId(selectedEventOption?.id ?? 'hd-bridal');

  const activeServiceName = activeBag
    ? activeBag.summaryTitle
    : usingBagItems || bookingModeTab === 'studio'
    ? studioSummary.name
    : selectedEventOption
    ? lang === 'ta'
      ? selectedEventOption.taName
      : selectedEventOption.name
    : lang === 'ta'
    ? 'மணப்பெண் சேவையைத் தேர்ந்தெடுக்கவும்'
    : 'No bridal service selected yet';

  const activePriceLabel = activeBag
    ? activeBag.estimatedTotalLabel
    : usingBagItems || bookingModeTab === 'studio'
    ? studioSummary.priceLabel
    : selectedEventOption?.priceLabel ?? '—';

  const activeEstimatedMinutes = activeBag
    ? activeBag.estimatedMinutes
    : usingBagItems || bookingModeTab === 'studio'
    ? studioSummary.estimatedMinutes
    : selectedEventOption?.estimatedMinutes ?? 180;

  const durationValidation = useMemo(
    () => validateBookingDurationMinutes(activeEstimatedMinutes),
    [activeEstimatedMinutes]
  );

  const requiredSlots = useMemo(
    () =>
      durationValidation.valid
        ? durationValidation.slotCount
        : calculateRequiredSlots(activeEstimatedMinutes),
    [durationValidation, activeEstimatedMinutes]
  );

  const attemptIdempotencyRef = useRef<{ signature: string; key: string } | null>(null);

  // Real-time Supabase live slot locks subscription for selectedDate
  useEffect(() => {
    setLoadingSlots(true);
    setStreamError('');
    setSelectedHour(null);
    setWaitlistOpen(false);

    const unsubscribe = subscribeDateSlotLocksByChair(
      selectedDate,
      (locks) => {
        setDualLocks(locks);
        setLoadingSlots(false);
      },
      (err) => {
        setStreamError(err.message || 'Unable to sync live availability.');
        setLoadingSlots(false);
      }
    );

    return () => unsubscribe();
  }, [selectedDate]);

  const activeChairLocks = dualLocks[activeChair];
  const activeHoliday = useMemo(
    () => findHolidayForDate(studioSettings, selectedDate, activeChair),
    [studioSettings, selectedDate, activeChair]
  );
  const activeChairCloseHour =
    activeChair === 'bridal' ? studioSettings.bridalCloseHour : studioSettings.salonCloseHour;
  const activeChairHours = useMemo(
    () => getChairHoursFromSettings(studioSettings, activeChair),
    [studioSettings, activeChair]
  );

  useEffect(() => {
    if (selectedHour === null) return;
    if (activeHoliday) {
      setSelectedHour(null);
      return;
    }
    const evaluation = evaluateConsecutiveStartHour(
      selectedDate,
      selectedHour,
      requiredSlots,
      activeChairLocks,
      activeChair
    );
    if (!evaluation.available) {
      setSelectedHour(null);
      if (evaluation.reason === 'locked' || evaluation.reason === 'blocked_ahead') {
        setFormError(requiredSlots > 1 ? copy.booking.errBlockTaken : copy.booking.errSlotTaken);
      }
    } else if (selectedHour + requiredSlots > activeChairCloseHour) {
      setSelectedHour(null);
    }
  }, [
    activeHoliday,
    activeChairLocks,
    activeChairCloseHour,
    selectedHour,
    selectedDate,
    requiredSlots,
    activeChair,
    copy.booking.errBlockTaken,
    copy.booking.errSlotTaken,
  ]);

  // ONE unified non-duplicate time grid, automatically hiding passed slots for today
  const visibleSlots = useMemo(() => {
    if (activeHoliday) return [];
    return activeChairHours
      .filter((hr) => !isSlotInPast(selectedDate, hr))
      .map((hr) => {
        const evalRes = evaluateConsecutiveStartHour(
          selectedDate,
          hr,
          requiredSlots,
          activeChairLocks,
          activeChair
        );
        const fitsClosingHour = hr + requiredSlots <= activeChairCloseHour;
        return {
          hour: hr,
          label: formatHourLabel(hr),
          available: evalRes.available && fitsClosingHour,
          reason: evalRes.available ? (fitsClosingHour ? null : 'exceeds_closing') : evalRes.reason,
        };
      });
  }, [
    activeHoliday,
    activeChairHours,
    activeChairCloseHour,
    selectedDate,
    requiredSlots,
    activeChairLocks,
    activeChair,
  ]);

  const openSlotCount = useMemo(
    () => visibleSlots.filter((s) => s.available).length,
    [visibleSlots]
  );

  const selectedHours = useMemo(
    () => (selectedHour !== null ? getConsecutiveHours(selectedHour, requiredSlots) : []),
    [selectedHour, requiredSlots]
  );

  const needsVenueAddress = isBridalFlow && eventPlace === 'venue';

  const scrollToCard = (ref: React.RefObject<HTMLDivElement | null>) => {
    const el = ref.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top - 84;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  useEffect(() => {
    if (focusStep3Tick > 0) {
      scrollToCard(detailsCardRef);
    }
  }, [focusStep3Tick]);

  const handleModeSwitch = (nextMode: BookingModeTab) => {
    setBookingModeTab(nextMode);
    setSelectedHour(null);
    setFormError('');
    if (nextMode === 'studio') {
      setActiveChair('salon');
      setEventPlace('studio');
    } else {
      setActiveChair('bridal');
    }
  };

  const handleToggleStudioService = (id: string) => {
    if (onToggleBagItem) {
      onToggleBagItem(id);
    } else {
      setSelectedStudioIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    }
    if (useBagMode) {
      setUseBagMode(false);
      onClearBagSelection?.();
    }
    setBookingModeTab('studio');
    setActiveChair('salon');
    setEventPlace('studio');
    setSelectedHour(null);
    setFormError('');
  };

  const handleClearStudioServices = () => {
    if (onClearBag) {
      onClearBag();
    } else {
      setSelectedStudioIds([]);
    }
    setSelectedHour(null);
    setFormError('');
  };

  const handleToggleBridalOption = (opt: BridalServiceOption) => {
    setSelectedEventId((prev) => (prev === opt.id ? null : opt.id));
    setBookingModeTab('events');
    setActiveChair('bridal');
    setSelectedHour(null);
    setFormError('');
  };

  const handleConfirmBooking = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!hasServiceSelection) {
      setFormError(
        lang === 'ta'
          ? 'முதலில் குறைந்தது ஒரு சேவையைத் தேர்ந்தெடுக்கவும்.'
          : 'Please select at least one service in Step 01 to continue.'
      );
      scrollToCard(serviceCardRef);
      return;
    }

    if (activeHoliday) {
      setFormError(
        lang === 'ta'
          ? `${formatPrettyDate(selectedDate, lang)} விடுமுறை (${getLocalizedHolidayLabel(
              activeHoliday,
              lang
            )}). வேறு தேதியைத் தேர்ந்தெடுக்கவும்.`
          : `Closed on ${formatPrettyDate(selectedDate, lang)} (${getLocalizedHolidayLabel(
              activeHoliday,
              lang
            )}). Please choose another date.`
      );
      scrollToCard(slotCardRef);
      return;
    }

    if (submitting) return;

    if (!durationValidation.valid) {
      setFormError(lang === 'ta' ? durationValidation.messageTa : durationValidation.messageEn);
      scrollToCard(serviceCardRef);
      return;
    }

    if (selectedHour === null) {
      setFormError(copy.booking.errSelectSlot);
      scrollToCard(slotCardRef);
      return;
    }

    const evaluation = evaluateConsecutiveStartHour(
      selectedDate,
      selectedHour,
      requiredSlots,
      activeChairLocks,
      activeChair
    );
    const fitsClosingHour = selectedHour + requiredSlots <= activeChairCloseHour;
    if (!evaluation.available) {
      if (evaluation.reason === 'past') {
        setFormError(copy.booking.errPastSlot);
      } else if (evaluation.reason === 'exceeds_closing') {
        setFormError(
          lang === 'ta'
            ? `இந்தச் சேவை ${formatHourLabel(activeChairCloseHour)}-க்கு மேல் நீளும். முந்தைய நேரத்தைத் தேர்ந்தெடுக்கவும்.`
            : `This service extends past ${formatHourLabel(activeChairCloseHour)}. Please select an earlier start time.`
        );
      } else {
        setFormError(requiredSlots > 1 ? copy.booking.errBlockTaken : copy.booking.errSlotTaken);
      }
      scrollToCard(slotCardRef);
      return;
    }
    if (!fitsClosingHour) {
      setFormError(
        lang === 'ta'
          ? `இந்தச் சேவை ${formatHourLabel(activeChairCloseHour)}-க்கு மேல் நீளும். முந்தைய நேரத்தைத் தேர்ந்தெடுக்கவும்.`
          : `This service extends past ${formatHourLabel(activeChairCloseHour)}. Please select an earlier start time.`
      );
      scrollToCard(slotCardRef);
      return;
    }

    if (customerName.trim().length < 2) {
      setFormError(copy.booking.errName);
      scrollToCard(detailsCardRef);
      return;
    }

    if (customerPhone.replace(/\D/g, '').length < 10) {
      setFormError(copy.booking.errPhone);
      scrollToCard(detailsCardRef);
      return;
    }

    if (needsVenueAddress && eventAddress.trim().length < 5) {
      setFormError(
        lang === 'ta'
          ? 'நிகழ்வு / வீட்டு முகவரியை முழுமையாக உள்ளிடவும்.'
          : 'Please enter your venue or home address.'
      );
      scrollToCard(serviceCardRef);
      return;
    }

    const noteParts: string[] = [];
    if (!activeBag && bookingModeTab === 'studio' && studioSummary.itemsNote) {
      noteParts.push(studioSummary.itemsNote);
    }
    if (isBridalFlow) {
      if (eventPlace === 'venue') {
        noteParts.push(`Venue Visit Address: ${eventAddress.trim()}`);
      } else {
        noteParts.push('Location: At BE BLUSH Studio');
      }
    }
    if (notes.trim()) {
      noteParts.push(notes.trim());
    }
    const mergedNotes = noteParts.join(' · ').slice(0, 280);

    const attemptSignature = JSON.stringify({
      date: selectedDate,
      chair: activeChair,
      hour: selectedHour,
      serviceId: activeServiceId,
      serviceIds: activeServiceIds,
      customerName: customerName.trim(),
      customerPhone: customerPhone.replace(/\D/g, ''),
      notes: mergedNotes,
    });
    if (
      !attemptIdempotencyRef.current ||
      attemptIdempotencyRef.current.signature !== attemptSignature
    ) {
      const newKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `bkidem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      attemptIdempotencyRef.current = { signature: attemptSignature, key: newKey };
    }

    setSubmitting(true);
    try {
      const booking = await createSlotHold({
        date: selectedDate,
        chairId: activeChair,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes: activeEstimatedMinutes,
        serviceId: activeServiceId,
        serviceIds: activeServiceIds,
        serviceName: activeServiceName,
        priceLabel: activePriceLabel,
        customerName,
        customerPhone,
        notes: mergedNotes,
        idempotencyKey: attemptIdempotencyRef.current.key,
      });

      attemptIdempotencyRef.current = null;
      setConfirmedTicket(booking);
      onClearBag?.();
      setSelectedHour(null);
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setShowNoteField(false);
      setEventAddress('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to confirm slot right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const bookingTypeLabel =
    bookingModeTab === 'studio'
      ? lang === 'ta'
        ? 'ஸ்டுடியோ வருகை'
        : 'Studio Visit'
      : lang === 'ta'
        ? 'மணப்பெண் & சிறப்பு நிகழ்வுகள்'
        : 'Special Events & Bridal';

  const formattedSelectedSlot =
    selectedHour !== null
      ? formatSlotRange(selectedHour, requiredSlots)
      : lang === 'ta'
        ? 'நேரத்தைத் தேர்ந்தெடுக்கவும்'
        : 'Select an open time';

  const formattedDateShort = formatPrettyDate(selectedDate);

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2] text-[#1e1a17]">
      {/* =====================================================================
       * 1. MINIMAL LUXURY BOOKING HEADER
       * ===================================================================== */}
      <header className="sticky top-0 z-40 bg-[#faf7f2]/96 backdrop-blur-md border-b border-[#e2d7c5]">
        <div className="max-w-[1080px] mx-auto h-14 sm:h-16 px-4 sm:px-6 grid grid-cols-3 items-center">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => onBackHome?.()}
              className="min-h-[44px] -ml-2 px-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#1e1a17] hover:text-[#9e7828] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {lang === 'ta' ? 'முகப்புக்குத் திரும்பு' : 'BACK TO HOME'}
              </span>
              <span className="sm:hidden">{lang === 'ta' ? 'முகப்பு' : 'BACK'}</span>
            </button>
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onBackHome?.()}
              aria-label="BE BLUSH Professional Beauty Salon & Academy Home"
              className="py-1 inline-flex items-center justify-center cursor-pointer"
            >
              <BeBlushOfficialLogo variant="bookingHeader" />
            </button>
          </div>

          <div className="flex items-center justify-end">
            <LanguageSwitcher lang={lang} onChange={onChangeLang} tone="ivory" compact />
          </div>
        </div>
      </header>

      {/* =====================================================================
       * 2. MAIN EDITORIAL BOOKING CANVAS
       * ===================================================================== */}
      <main className="flex-1 w-full max-w-[1080px] mx-auto px-4 sm:px-6 pt-8 sm:pt-11 pb-36 md:pb-16">
        {/* Clean Editorial Page Header */}
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
          {activeOffer && activeOfferCopy && (
            <div className="mb-4 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[#062619] text-[#E5C158] border border-[#D4AF37]/45 text-[11px] font-semibold">
              <span>{activeOfferCopy.title}</span>
              {activeOfferCopy.highlight && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-white">{activeOfferCopy.highlight}</span>
                </>
              )}
            </div>
          )}
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9e7828] mb-2.5">
            {lang === 'ta'
              ? `நேரடி ஸ்டுடியோ அட்டவணை • ${formatChairWindowLabel(
                  studioSettings.salonOpenHour,
                  studioSettings.salonCloseHour
                )}`
              : `LIVE STUDIO SCHEDULE • ${formatChairWindowLabel(
                  studioSettings.salonOpenHour,
                  studioSettings.salonCloseHour
                )}`}
          </p>
          <h1 className="font-editorial text-[clamp(2.15rem,5vw,3.25rem)] leading-[1.08] font-medium text-[#1e1a17] text-balance">
            {lang === 'ta' ? 'உங்கள் நேரத்தை முன்பதிவு செய்க' : 'Book Your Appointment'}
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-[#635a52]">
            {lang === 'ta'
              ? '3 மணி நேர நேரடி முன்பதிவு பாஸ் & வாட்ஸ்அப் பகிர்வு • முன்பணம் தேவையில்லை.'
              : 'Live 3-hour slot hold & calendar pass • No advance fee required.'}
          </p>
          <motion.button
            type="button"
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setManagePrefill({ ref: '', phone: '' });
              setManageModalOpen(true);
            }}
            className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-sm border border-[#D4AF37]/65 bg-white hover:bg-[#062619] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#062619] hover:text-[#E5C158] transition-colors cursor-pointer shadow-xs"
          >
            <Calendar className="w-3.5 h-3.5 text-[#9E7828]" />
            <span>
              {lang === 'ta' ? 'ஏற்கனவே உள்ள முன்பதிவை மாற்ற' : 'Manage or Reschedule Existing Booking'}
            </span>
          </motion.button>
        </div>

        {confirmedTicket ? (
          <div className="max-w-2xl mx-auto">
            <BookingConfirmationPass
              booking={confirmedTicket}
              lang={lang}
              onBookAnother={() => {
                setConfirmedTicket(null);
                setFormError('');
              }}
              onOpenManageBooking={(ref, phone) => {
                setManagePrefill({ ref, phone });
                setManageModalOpen(true);
              }}
            />
          </div>
        ) : (
          /* ===================================================================
           * 3. STREAMLINED 3-STEP BOOKING FLOW (2-COL DESKTOP / 1-COL MOBILE)
           * =================================================================== */
          <form
            onSubmit={handleConfirmBooking}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          >
            {/* LEFT COLUMN: 3 CRISP HAIRLINE-BORDERED CARDS */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              {/* ---------------------------------------------------------------
               * STEP 01 — CHOOSE VISIT TYPE & SERVICE
               * --------------------------------------------------------------- */}
              <section
                ref={serviceCardRef}
                className="rounded-sm bg-white border border-[#e2d7c5] p-5 sm:p-6"
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9e7828] mb-1">
                  {lang === 'ta' ? 'படி 01' : 'STEP 01'}
                </p>
                <h2 className="font-editorial text-2xl sm:text-[1.65rem] font-medium text-[#1e1a17] mb-4">
                  {lang === 'ta' ? 'வருகை & சேவையைத் தேர்ந்தெடுக்கவும்' : 'Choose Visit Type & Service'}
                </h2>

                {/* Two Sharp Architectural Toggle Cards */}
                <div
                  role="tablist"
                  aria-label={lang === 'ta' ? 'வருகை வகை' : 'Visit type'}
                  className="grid grid-cols-2 gap-3 mb-5"
                >
                  {(
                    [
                      {
                        key: 'studio' as const,
                        title: lang === 'ta' ? 'ஸ்டுடியோ வருகை' : 'Studio Visit',
                        sub: lang === 'ta' ? 'வழக்கமான & சரும சேவைகள்' : 'Regular & Skin Rituals',
                      },
                      {
                        key: 'events' as const,
                        title: lang === 'ta' ? 'மணப்பெண் & நிகழ்வுகள்' : 'Special Events & Bridal',
                        sub:
                          lang === 'ta'
                            ? `முகூர்த்தம் ${formatHourLabel(studioSettings.bridalOpenHour)} முதல்`
                            : `Muhurtham from ${formatHourLabel(studioSettings.bridalOpenHour)}`,
                      },
                    ] as const
                  ).map((mode) => {
                    const isActive = bookingModeTab === mode.key;
                    return (
                      <motion.button
                        key={mode.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleModeSwitch(mode.key)}
                        className={`relative text-left p-3.5 sm:p-4 rounded-sm border transition-colors cursor-pointer overflow-hidden ${
                          isActive
                            ? 'border-[#c59a38] text-[#faf7f2]'
                            : 'bg-[#faf7f2] text-[#1e1a17] border-[#e2d7c5] hover:border-[#c59a38]'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="booking-mode-card-bg"
                            transition={LUXURY_SPRING}
                            className="absolute inset-0 bg-[#0f2b22]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10 block text-xs sm:text-sm font-semibold leading-snug">
                          {mode.title}
                        </span>
                        <span
                          className={`relative z-10 block text-[11px] mt-1 ${
                            isActive ? 'text-[#c59a38]' : 'text-[#635a52]'
                          }`}
                        >
                          {mode.sub}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Pre-selected Bag Summary OR Studio Picker OR Bridal List */}
                {activeBag ? (
                  <div className="rounded-sm bg-[#f2ebe1] border border-[#e2d7c5] p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0f2b22]">
                        {activeBag.summaryTitle}
                      </p>
                      <p className="text-xs text-[#635a52] mt-1 tabular-nums">
                        {formatDurationCompact(activeBag.estimatedMinutes)} ·{' '}
                        {activeBag.estimatedTotalLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUseBagMode(false);
                        onClearBagSelection?.();
                      }}
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0f2b22] hover:text-[#9e7828] underline underline-offset-2 shrink-0 cursor-pointer"
                    >
                      {lang === 'ta' ? 'மாற்று' : 'Change'}
                    </button>
                  </div>
                ) : bookingModeTab === 'studio' ? (
                  <StudioServicePicker
                    lang={lang}
                    selectedIds={effectiveStudioIds}
                    onToggleService={handleToggleStudioService}
                    onClearAll={handleClearStudioServices}
                    onOpenFullMenuPage={onOpenServices}
                    onOpenBag={onOpenBag}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-sm border border-[#e2d7c5] bg-[#faf7f2] divide-y divide-[#e2d7c5]/75">
                      {bridalOptions.map((opt) => {
                        const isSelected = selectedEventId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleToggleBridalOption(opt)}
                            aria-pressed={isSelected}
                            className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isSelected ? 'bg-[#f2ebe1]' : 'bg-[#faf7f2] hover:bg-white'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-semibold leading-snug ${
                                  isSelected ? 'text-[#0f2b22]' : 'text-[#1e1a17]'
                                }`}
                              >
                                {lang === 'ta' ? opt.taName : opt.name}
                              </p>
                              <p className="text-xs text-[#635a52] mt-0.5 tabular-nums">
                                {formatDurationCompact(opt.estimatedMinutes)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-sm font-semibold text-[#0f2b22] tabular-nums">
                                {opt.priceLabel}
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

                    {/* Studio vs Venue Location Option for Special Events & Bridal */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEventPlace('studio')}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-sm text-[11px] font-semibold uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                            eventPlace === 'studio'
                              ? 'bg-[#0f2b22] text-[#faf7f2] border-[#c59a38]'
                              : 'bg-[#faf7f2] text-[#635a52] border-[#e2d7c5] hover:border-[#0f2b22]'
                          }`}
                        >
                          {lang === 'ta' ? 'BE BLUSH ஸ்டுடியோவில்' : 'At BE BLUSH Studio'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEventPlace('venue')}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-sm text-[11px] font-semibold uppercase tracking-[0.12em] border transition-colors cursor-pointer ${
                            eventPlace === 'venue'
                              ? 'bg-[#0f2b22] text-[#faf7f2] border-[#c59a38]'
                              : 'bg-[#faf7f2] text-[#635a52] border-[#e2d7c5] hover:border-[#0f2b22]'
                          }`}
                        >
                          {lang === 'ta' ? 'மண்டபம் / வீட்டில்' : 'At Event Venue / Home'}
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {eventPlace === 'venue' && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: LUXURY_EASE }}
                            className="overflow-hidden"
                          >
                            <input
                              type="text"
                              value={eventAddress}
                              onChange={(e) => setEventAddress(e.target.value)}
                              placeholder={
                                lang === 'ta'
                                  ? 'மண்டபம் / வீட்டு முகவரி (ஆம்பூர் / வாணியம்பாடி / வேலூர்)'
                                  : 'Enter wedding hall or home address (Ambur / Vaniyambadi / Vellore)'
                              }
                              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-sm bg-[#faf7f2] border border-[#e2d7c5] focus:border-[#0f2b22] text-sm text-[#1e1a17] placeholder:text-[#857a6f] focus:outline-none"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {/* Subtle 1-Line Academy WhatsApp Enquiry Link */}
                <div className="mt-4 pt-3.5 border-t border-[#e2d7c5]/80">
                  <a
                    href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                      ACADEMY_WHATSAPP_MESSAGE
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-wrap items-center gap-1.5 text-xs text-[#635a52] hover:text-[#0f2b22] transition-colors"
                  >
                    <span>
                      {lang === 'ta'
                        ? 'அழகுக்கலை அகாடமி பயிற்சிக்கு விசாரிக்கிறீர்களா?'
                        : 'Enquiring about Beauty Academy courses?'}
                    </span>
                    <span className="font-semibold text-[#0f2b22]">
                      {lang === 'ta'
                        ? 'நேரடியாக வாட்ஸ்அப்பில் கேட்க →'
                        : 'Message us directly on WhatsApp →'}
                    </span>
                  </a>
                </div>
              </section>

              {/* ---------------------------------------------------------------
               * STEP 02 — PICK DATE & OPEN TIME SLOT (ONE UNIFIED GRID)
               * --------------------------------------------------------------- */}
              <section
                ref={slotCardRef}
                className="rounded-sm bg-white border border-[#e2d7c5] p-5 sm:p-6"
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9e7828] mb-1">
                  {lang === 'ta' ? 'படி 02' : 'STEP 02'}
                </p>
                <h2 className="font-editorial text-2xl sm:text-[1.65rem] font-medium text-[#1e1a17] mb-4">
                  {lang === 'ta' ? 'தேதி & நேரத்தைத் தேர்ந்தெடுக்கவும்' : 'Pick Date & Open Time Slot'}
                </h2>

                <CompactDatePicker
                  lang={lang}
                  selectedDate={selectedDate}
                  onSelectDate={(nextDate) => {
                    setSelectedDate(nextDate);
                    setFormError('');
                  }}
                />

                {/* ONE Unified Live Time-Slot Grid (Passed hours hidden automatically) */}
                <div className="mt-5 pt-4 border-t border-[#e2d7c5]/80">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#635a52]">
                      {lang === 'ta' ? 'கிடைக்கும் நேரங்கள்' : 'Available Times'}
                    </span>
                    {!loadingSlots && openSlotCount > 0 && (
                      <span className="text-xs text-[#635a52] tabular-nums">
                        {openSlotCount} {lang === 'ta' ? 'திறந்த நேரங்கள்' : 'open'}
                      </span>
                    )}
                  </div>

                  {streamError ? (
                    <QuotaFallbackNotice
                      lang={lang}
                      errorMessage={streamError}
                      whatsappContextText={`Hi BE BLUSH Ambur, I want to book ${activeServiceName} on ${formattedDateShort}.`}
                    />
                  ) : loadingSlots ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className="h-11 rounded-sm bg-[#f2ebe1] animate-pulse" />
                      ))}
                    </div>
                  ) : activeHoliday ? (
                    <div className="rounded-sm bg-[#fff8ea] border border-[#e7cf9b] p-5 text-center space-y-3">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9e7828]">
                        {lang === 'ta' ? 'ஸ்டுடியோ விடுமுறை' : 'STUDIO HOLIDAY'}
                      </p>
                      <p className="text-sm font-semibold text-[#1e1a17]">
                        {getLocalizedHolidayLabel(activeHoliday, lang)}
                      </p>
                      <p className="text-xs text-[#635a52]">
                        {lang === 'ta'
                          ? 'இந்த நாளில் முன்பதிவு இல்லை. மற்றொரு நாளைத் தேர்ந்தெடுக்கவும்.'
                          : 'Bookings are closed on this date. Please pick another date.'}
                      </p>
                      {selectedDate !== tomorrowStr && (
                        <button
                          type="button"
                          onClick={() => setSelectedDate(tomorrowStr)}
                          className="min-h-[42px] px-5 py-2 rounded-sm bg-[#0f2b22] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {lang === 'ta' ? 'நாளைய நேரங்கள்' : 'View Tomorrow’s Slots'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : visibleSlots.length === 0 ? (
                    <div className="rounded-sm bg-[#faf7f2] border border-[#e2d7c5] p-5 text-center space-y-3">
                      <p className="text-sm text-[#635a52]">
                        {lang === 'ta'
                          ? 'இன்றைய நேரங்கள் முடிந்துவிட்டன. நாளைய திறந்த நேரங்களைப் பார்க்கவும்.'
                          : 'All slots for today have passed. View tomorrow’s open times.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedDate(tomorrowStr)}
                        className="min-h-[42px] px-5 py-2 rounded-sm bg-[#0f2b22] text-[#faf7f2] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>
                          {lang === 'ta' ? 'நாளைய நேரங்கள்' : 'View Tomorrow’s Slots'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={selectedDate}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: LUXURY_EASE }}
                          className="grid grid-cols-3 sm:grid-cols-4 gap-2"
                        >
                          {visibleSlots.map((slot) => {
                            const isStartSelected = selectedHour === slot.hour;
                            const isLinkedSelected =
                              selectedHours.includes(slot.hour) && !isStartSelected;
                            const isActive = isStartSelected || isLinkedSelected;

                            return (
                              <motion.button
                                key={slot.hour}
                                type="button"
                                disabled={!slot.available && !isActive}
                                aria-pressed={isActive}
                                whileTap={slot.available ? { scale: 0.93 } : undefined}
                                onClick={() => {
                                  if (!slot.available) return;
                                  setSelectedHour(isStartSelected ? null : slot.hour);
                                  setFormError('');
                                }}
                                className={`min-h-[44px] px-2 py-2 rounded-sm text-xs sm:text-[13px] tabular-nums whitespace-nowrap border transition-colors flex items-center justify-center ${
                                  isActive
                                    ? 'bg-[#c59a38] text-[#0f2b22] border-[#a88026] font-semibold cursor-pointer shadow-xs'
                                    : slot.available
                                      ? 'bg-[#faf7f2] text-[#1e1a17] border-[#e2d7c5] hover:border-[#0f2b22] hover:bg-white font-medium cursor-pointer'
                                      : 'bg-[#f4efe7] text-[#b4aaa0] border-[#ebe3d6] line-through cursor-not-allowed'
                                }`}
                              >
                                {slot.label}
                              </motion.button>
                            );
                          })}
                        </motion.div>
                      </AnimatePresence>

                      {openSlotCount === 0 && (
                        <div className="mt-4 pt-3 border-t border-[#e2d7c5]/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#635a52]">
                          <span>
                            {lang === 'ta'
                              ? 'இந்த நாளில் நேரங்கள் நிரம்பிவிட்டன.'
                              : 'Fully booked on this date.'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setWaitlistOpen((prev) => !prev)}
                            className="font-semibold text-[#0f2b22] underline underline-offset-2 cursor-pointer"
                          >
                            {lang === 'ta' ? 'காத்திருப்புப் பட்டியலில் சேர்' : 'Join Priority Waitlist'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {waitlistOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="overflow-hidden mt-4"
                    >
                      <WaitlistCard
                        lang={lang}
                        date={selectedDate}
                        chairId={activeChair}
                        initialWindow={waitlistWindow}
                        serviceId={activeServiceId}
                        serviceName={activeServiceName}
                        priceLabel={activePriceLabel}
                        estimatedMinutes={activeEstimatedMinutes}
                        slotCount={requiredSlots}
                        initialName={customerName}
                        initialPhone={customerPhone}
                        onClose={() => setWaitlistOpen(false)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              {/* ---------------------------------------------------------------
               * STEP 03 — CONFIRMED BAG SERVICES (WITH ESTIMATED TIME) & DETAILS
               * --------------------------------------------------------------- */}
              <section
                ref={detailsCardRef}
                className="rounded-sm bg-white border border-[#e2d7c5] p-5 sm:p-6"
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#9e7828] mb-1">
                  {lang === 'ta' ? 'படி 03' : 'STEP 03'}
                </p>
                <h2 className="font-editorial text-2xl sm:text-[1.65rem] font-medium text-[#1e1a17] mb-4">
                  {lang === 'ta'
                    ? 'உறுதி செய்யப்பட்ட சேவைகள் & தொடர்பு விவரங்கள்'
                    : 'Confirmed Bag Services & Contact Details'}
                </h2>

                {/* Confirmed Bag Services Summary with Individual & Total Estimated Time */}
                <div className="mb-5 rounded-sm border border-[#D4AF37]/60 bg-[#FAF8F4] overflow-hidden">
                  <div className="bg-[#062619] text-[#FDFBF7] px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/30">
                    <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5C158]">
                      <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ta'
                          ? 'பையில் உறுதி செய்யப்பட்ட சேவைகள்'
                          : 'Confirmed Services from Your Bag'}
                      </span>
                    </span>

                    {onOpenBag && selectedStudioItems.length > 0 && bookingModeTab === 'studio' && (
                      <button
                        type="button"
                        onClick={onOpenBag}
                        className="text-[11px] font-semibold text-[#FDFBF7] hover:text-[#E5C158] underline underline-offset-4 cursor-pointer"
                      >
                        {lang === 'ta' ? 'பையைத் திருத்து' : 'Edit Bag'}
                      </button>
                    )}
                  </div>

                  {bookingModeTab === 'studio' && selectedStudioItems.length > 0 ? (
                    <>
                      <ul className="divide-y divide-[#E6DEC8] bg-white">
                        <AnimatePresence initial={false}>
                          {selectedStudioItems.map((item) => (
                            <motion.li
                              key={item.id}
                              layout
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 12 }}
                              transition={{ duration: 0.2, ease: LUXURY_EASE }}
                              className="px-4 py-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-[#13221B] leading-snug break-words">
                                  {getLocalizedServiceName(item, lang)}
                                </p>
                                <p className="text-xs text-[#4E5852] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3 h-3 text-[#9E7828] shrink-0" />
                                  <span>
                                    {lang === 'ta'
                                      ? `மதிப்பிடப்பட்ட நேரம்: ${formatDurationCompact(item.estimatedMinutes)}`
                                      : `Est. Time: ${formatDurationCompact(item.estimatedMinutes)}`}
                                  </span>
                                </p>
                              </div>
                              <div className="flex items-center gap-2.5 shrink-0">
                                <span className="font-editorial text-base font-bold text-[#062619] tabular-nums">
                                  {formatServicePriceLocalized(item.price, Boolean(item.isOnwards), lang)}
                                </span>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.86 }}
                                  onClick={() => handleToggleStudioService(item.id)}
                                  aria-label={`Remove ${getLocalizedServiceName(item, lang)}`}
                                  className="w-7 h-7 rounded-sm hover:bg-[#FEF2F2] text-[#635a52] hover:text-[#A62626] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </motion.button>
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                      <div className="px-4 py-3 bg-[#FAF4E4] border-t border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#062619]">
                          <Clock className="w-3.5 h-3.5 text-[#9E7828] shrink-0" />
                          <span>
                            {lang === 'ta'
                              ? `மொத்த நேரம்: ${formatDurationCompact(activeEstimatedMinutes)} (${requiredSlots} ஸ்லாட்)`
                              : `Total Est. Time: ${formatDurationCompact(activeEstimatedMinutes)} · ${
                                  requiredSlots === 1 ? '1 slot' : `${requiredSlots} slots`
                                }`}
                          </span>
                        </span>
                        <span className="font-editorial text-lg font-bold text-[#062619]">
                          {activePriceLabel}
                        </span>
                      </div>
                    </>
                  ) : selectedEventOption && bookingModeTab === 'events' ? (
                    <div className="p-4 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#13221B]">
                          {lang === 'ta' ? selectedEventOption.taName : selectedEventOption.name}
                        </p>
                        <p className="text-xs text-[#4E5852] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-[#9E7828]" />
                          <span>
                            Est. Time: {formatDurationCompact(selectedEventOption.estimatedMinutes)} ·{' '}
                            {requiredSlots} {requiredSlots === 1 ? 'slot' : 'slots'}
                          </span>
                        </p>
                      </div>
                      <span className="font-editorial text-lg font-bold text-[#062619] tabular-nums">
                        {selectedEventOption.priceLabel}
                      </span>
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[#4E5852] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {lang === 'ta'
                          ? 'இன்னும் எந்த சேவையும் பையில் சேர்க்கப்படவில்லை. படி 01-இல் அல்லது முழு மெனுவில் சேவைகளைத் தேர்ந்தெடுக்கவும்.'
                          : 'No services in your Bag yet. Pick treatments in Step 01 or from the Full Menu.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => scrollToCard(serviceCardRef)}
                        className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#062619] underline decoration-[#D4AF37] underline-offset-4 cursor-pointer"
                      >
                        {lang === 'ta' ? 'படி 01-க்குச் செல்' : 'Select Services ↑'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="booking-full-name"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#635a52] mb-1.5"
                    >
                      {lang === 'ta' ? 'முழுப் பெயர்' : 'Full Name'}
                    </label>
                    <input
                      id="booking-full-name"
                      type="text"
                      autoComplete="name"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (formError) setFormError('');
                      }}
                      placeholder={lang === 'ta' ? 'எ.கா. பிரியா எஸ்.' : 'e.g. Priya S.'}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-sm bg-[#faf7f2] border border-[#e2d7c5] focus:border-[#0f2b22] text-sm text-[#1e1a17] placeholder:text-[#8f857b] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="booking-whatsapp-phone"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#635a52] mb-1.5"
                    >
                      {lang === 'ta' ? 'வாட்ஸ்அப் மொபைல் எண் (+91)' : 'WhatsApp Mobile Number (+91)'}
                    </label>
                    <div className="flex items-center rounded-sm bg-[#faf7f2] border border-[#e2d7c5] focus-within:border-[#0f2b22] overflow-hidden transition-colors">
                      <span className="pl-3.5 pr-2 text-sm font-semibold text-[#635a52] tabular-nums select-none">
                        +91
                      </span>
                      <input
                        id="booking-whatsapp-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(e.target.value);
                          if (formError) setFormError('');
                        }}
                        placeholder="98765 43210"
                        className="w-full min-h-[46px] pr-3.5 py-2.5 bg-transparent text-sm text-[#1e1a17] tabular-nums placeholder:text-[#8f857b] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Collapsible Optional Note Toggle */}
                <div className="mt-4">
                  {!showNoteField ? (
                    <button
                      type="button"
                      onClick={() => setShowNoteField(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2b22] hover:text-[#9e7828] transition-colors cursor-pointer py-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#9e7828]" />
                      <span>{lang === 'ta' ? 'விருப்ப குறிப்பு சேர்' : 'Add optional note'}</span>
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="booking-notes"
                          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#635a52]"
                        >
                          {lang === 'ta'
                            ? 'குறிப்பு (புடவை நிறம், விருப்ப நேரம்)'
                            : 'Notes (saree colour, preferred timing)'}
                        </label>
                        {!notes.trim() && (
                          <button
                            type="button"
                            onClick={() => setShowNoteField(false)}
                            aria-label="Hide optional note"
                            className="text-[#635a52] hover:text-[#0f2b22] p-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <textarea
                        id="booking-notes"
                        rows={2}
                        maxLength={220}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={
                          lang === 'ta'
                            ? 'புடவை நிறம், முகூர்த்த நேரம் அல்லது சிறப்பு தேவை...'
                            : 'Saree colour, preferred timing, or skin sensitivity...'
                        }
                        className="w-full px-3.5 py-2.5 rounded-sm bg-[#faf7f2] border border-[#e2d7c5] focus:border-[#0f2b22] text-sm text-[#1e1a17] placeholder:text-[#8f857b] focus:outline-none resize-none"
                      />
                    </div>
                  )}
                </div>

                {formError && (
                  <div className="mt-4 space-y-2">
                    <div
                      role="alert"
                      className="rounded-sm bg-[#fdeaea] border border-[#e7bcbc] px-3.5 py-2.5 text-xs font-medium text-[#8f2424] flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                    {(formError.toLowerCase().includes('quota') ||
                      formError.toLowerCase().includes('resource-exhausted') ||
                      formError.toLowerCase().includes('unable to confirm')) && (
                      <QuotaFallbackNotice
                        lang={lang}
                        whatsappContextText={`Hi BE BLUSH Ambur, I would like to book ${activeServiceName} on ${formattedDateShort}${selectedHour !== null ? ` at ${formatHourLabel(selectedHour)}` : ''}. Name: ${customerName}, Phone: ${customerPhone}`}
                      />
                    )}
                  </div>
                )}

                {/* Mobile Inline Full-Width Reserve & Direct WhatsApp Buttons */}
                <div className="md:hidden mt-5 pt-4 border-t border-[#e2d7c5]/80 space-y-2.5">
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileTap={{ scale: 0.97 }}
                    className="metallic-gold-btn luxury-gold-cta w-full min-h-[52px] px-4 py-3 rounded-sm disabled:opacity-60 text-xs font-bold uppercase tracking-[0.13em] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <RotateCw className="w-4 h-4 animate-spin shrink-0" />
                        <span>{lang === 'ta' ? 'உறுதிப்படுத்தப்படுகிறது...' : 'RESERVING...'}</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ta'
                            ? 'முன்பதிவு & வாட்ஸ்அப்பில் அனுப்பு →'
                            : 'RESERVE & SEND ON WHATSAPP →'}
                        </span>
                      </>
                    )}
                  </motion.button>

                  <motion.a
                    whileTap={{ scale: 0.97 }}
                    href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                      `Hi BE BLUSH Ambur, I would like to book ${activeServiceName} on ${formattedDateShort}${selectedHour !== null ? ` at ${formatHourLabel(selectedHour)}` : ''}.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-sm bg-[#167A4B] hover:bg-[#1A8E58] text-white text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ta'
                        ? `நேரடி வாட்ஸ்அப் உதவி • ${studioSettings.phonePrimary}`
                        : `DIRECT WHATSAPP CHAT • ${studioSettings.phonePrimary}`}
                    </span>
                  </motion.a>
                </div>
              </section>
            </div>

            {/* =================================================================
             * RIGHT COLUMN: STICKY LIVE RESERVATION SUMMARY CARD (DESKTOP)
             * ================================================================= */}
            <aside className="hidden md:block lg:col-span-5 lg:sticky lg:top-24">
              <div className="rounded-sm bg-white border border-[#e2d7c5] overflow-hidden shadow-[0_14px_34px_-24px_rgba(15,43,34,0.18)]">
                {/* Forest Emerald Header Bar */}
                <div className="bg-[#0f2b22] px-6 py-4 border-b border-[#c59a38]/35">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c59a38]">
                    {lang === 'ta' ? 'உங்கள் முன்பதிவு சுருக்கம்' : 'YOUR RESERVATION SUMMARY'}
                  </h2>
                </div>

                <div className="p-6">
                  <dl className="divide-y divide-[#e2d7c5]/80 text-sm">
                    <div className="pb-3.5 flex items-center justify-between gap-4">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#635a52]">
                        {lang === 'ta' ? 'வருகை வகை' : 'Visit Type'}
                      </dt>
                      <dd className="font-semibold text-[#0f2b22] text-right">
                        {bookingTypeLabel}
                      </dd>
                    </div>

                    <div className="py-3.5 space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#635a52] shrink-0 mt-0.5">
                          {lang === 'ta' ? 'சேவைகள்' : 'Services'}
                        </dt>
                        <dd className="font-semibold text-[#1e1a17] text-right leading-snug">
                          {activeServiceName}
                        </dd>
                      </div>
                      {hasServiceSelection && (
                        <div className="flex items-center justify-between text-xs text-[#635a52] tabular-nums pt-1">
                          <span>{formatDurationCompact(activeEstimatedMinutes)}</span>
                          <span className="text-base font-semibold text-[#0f2b22]">
                            {activePriceLabel}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="py-3.5 flex items-start justify-between gap-3">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#635a52] shrink-0 mt-0.5">
                        {lang === 'ta' ? 'தேதி & நேரம்' : 'Date & Slot'}
                      </dt>
                      <dd className="text-right tabular-nums">
                        <span className="block font-semibold text-[#1e1a17]">
                          {formattedDateShort}
                        </span>
                        <span
                          className={`block text-xs mt-0.5 ${
                            selectedHour !== null
                              ? 'font-semibold text-[#9e7828]'
                              : 'text-[#857a6f]'
                          }`}
                        >
                          {formattedSelectedSlot}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    className="metallic-gold-btn luxury-gold-cta mt-5 w-full min-h-[52px] px-5 py-3 rounded-sm disabled:opacity-60 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <RotateCw className="w-4 h-4 animate-spin shrink-0" />
                        <span>{lang === 'ta' ? 'உறுதிப்படுத்தப்படுகிறது...' : 'RESERVING...'}</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ta'
                            ? 'முன்பதிவு & வாட்ஸ்அப்பில் அனுப்பு →'
                            : 'RESERVE & SEND ON WHATSAPP →'}
                        </span>
                      </>
                    )}
                  </motion.button>

                  <motion.a
                    whileTap={{ scale: 0.98 }}
                    href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                      `Hi BE BLUSH Ambur, I would like help booking ${activeServiceName} on ${formattedDateShort}${selectedHour !== null ? ` at ${formatHourLabel(selectedHour)}` : ''}.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2.5 w-full min-h-[46px] px-4 py-2.5 rounded-sm bg-[#167A4B] hover:bg-[#1A8E58] text-white text-xs font-bold uppercase tracking-[0.13em] inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ta' ? 'நேரடி வாட்ஸ்அப்' : 'CHAT DIRECTLY ON WHATSAPP'}
                    </span>
                  </motion.a>

                  {/* Concise Trust Line */}
                  <div className="mt-4 pt-4 border-t border-[#e2d7c5]/80 space-y-2 text-xs text-[#635a52]">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0f2b22] shrink-0" />
                      <span>
                        {lang === 'ta'
                          ? 'ஸ்டுடியோவில் செலுத்தவும் (₹0 முன்பணம்)'
                          : 'Pay at Studio (₹0 Advance)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#0f2b22] shrink-0" />
                      <span>
                        {lang === 'ta'
                          ? '2 மணி நேரம் முன் இலவசமாக மாற்றலாம்'
                          : 'Free reschedule up to 2 hours before'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </form>
        )}
      </main>

      {/* =====================================================================
       * MOBILE STICKY BOTTOM SUMMARY & HIGH-VISIBILITY WHATSAPP BAR (PORTALED)
       * ===================================================================== */}
      {!confirmedTicket &&
        typeof document !== 'undefined' &&
        createPortal(
          <motion.div
            initial={false}
            animate={{
              y: chromeVisible ? 0 : '115%',
              opacity: chromeVisible ? 1 : 0,
            }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className={`md:hidden fixed bottom-0 left-0 right-0 z-[70] bg-[#062619]/98 backdrop-blur-md border-t border-[#D4AF37]/50 px-3.5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_rgba(4,24,16,0.48)] will-change-transform ${
              chromeVisible ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            role="region"
            aria-label="Reservation summary and confirmation"
            aria-hidden={!chromeVisible}
          >
            <div className="max-w-lg mx-auto space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <p className="font-semibold text-[#FDFBF7] truncate">
                  {hasServiceSelection ? activeServiceName : bookingTypeLabel}
                </p>
                <p className="text-[11px] font-semibold text-[#E5C158] shrink-0 tabular-nums">
                  {selectedHour !== null
                    ? `${formattedDateShort} · ${formatHourLabel(selectedHour)}`
                    : hasServiceSelection
                      ? activePriceLabel
                      : lang === 'ta'
                        ? '₹0 முன்பணம்'
                        : '₹0 Advance'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <motion.a
                  whileTap={{ scale: 0.95 }}
                  href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                    `Hi BE BLUSH Ambur, I want to book ${activeServiceName} on ${formattedDateShort}${selectedHour !== null ? ` at ${formatHourLabel(selectedHour)}` : ''}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="min-h-[46px] px-3.5 py-2.5 rounded-sm bg-[#167A4B] active:bg-[#12643D] border border-[#4AD991]/50 text-white text-[11px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ta' ? 'வாட்ஸ்அப்' : 'WHATSAPP'}</span>
                </motion.a>

                <motion.button
                  type="button"
                  disabled={submitting}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleConfirmBooking()}
                  className="metallic-gold-btn luxury-gold-cta flex-1 min-h-[46px] px-3.5 py-2.5 rounded-sm disabled:opacity-60 text-[11px] font-bold uppercase tracking-[0.11em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {submitting ? (
                    <RotateCw className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <MessageCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">
                    {submitting
                      ? lang === 'ta'
                        ? 'சேமிப்பு...'
                        : 'RESERVING...'
                      : lang === 'ta'
                        ? 'உறுதி & வாட்ஸ்அப் →'
                        : 'RESERVE & SEND WHATSAPP →'}
                  </span>
                </motion.button>
              </div>
            </div>
          </motion.div>,
          document.body
        )}

      {/* =====================================================================
       * CLEAN SINGLE-ROW MINIMAL FOOTER (NO ADMIN / STAFF LINKS)
       * ===================================================================== */}
      <footer className="w-full border-t border-[#e2d7c5] bg-[#faf7f2] py-5 pb-24 md:pb-6">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#635a52] text-center tabular-nums">
          <span>{studioSettings.cityShort}</span>
          <span aria-hidden="true">·</span>
          <a
            href={toTelHref(studioSettings.phonePrimary)}
            className="font-semibold text-[#0f2b22] hover:text-[#9e7828] transition-colors"
          >
            {studioSettings.phonePrimary}
          </a>
          <span aria-hidden="true">·</span>
          <span>© 2026 BE BLUSH</span>
        </div>
      </footer>

      {/* Self-Service My Booking Lookup / Reschedule / Cancel Modal */}
      <MyBookingModal
        isOpen={manageModalOpen}
        lang={lang}
        initialRef={managePrefill.ref}
        initialPhone={managePrefill.phone}
        onClose={() => setManageModalOpen(false)}
      />
    </div>
  );
};
