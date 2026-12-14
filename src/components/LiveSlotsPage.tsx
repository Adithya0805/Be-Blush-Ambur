import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BellPlus,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  GraduationCap,
  Home,
  Link2,
  MapPin,
  MessageCircle,
  RotateCw,
  Scissors,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { HOME_IMAGES } from '../data/reineHomeData';
import { ALL_MENU_SERVICES, EnrichedMenuServiceItem } from '../data/serviceMenuData';
import type { SelectedMenuPayload } from './SalonRateCard';
import { EditorialReveal, EditorialSubPageHero, LUXURY_EASE, LUXURY_SPRING } from './EditorialMotion';
import { DaylightBand, SlotTimeGrid } from './booking/SlotTimeGrid';
import { BookingConfirmationPass } from './booking/BookingConfirmationPass';
import { MyBookingModal } from './booking/MyBookingModal';
import { WaitlistCard } from './booking/WaitlistCard';
import { StudioServicePicker } from './booking/StudioServicePicker';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';
import {
  BookingRecord,
  buildPreBookingWhatsAppUrl,
  calculateRequiredSlots,
  ChairId,
  createEmptyDualChairLocks,
  createSlotHold,
  DualChairDateLocks,
  evaluateConsecutiveStartHour,
  fetchPublicWhatsAppMode,
  findNextOpenSlot,
  formatDurationCompact,
  formatPrettyDate,
  formatSlotRange,
  getChairLabel,
  getConsecutiveHours,
  getHoursForChair,
  getTodayDateString,
  getUpcomingDates,
  isBridalServiceSelection,
  isSlotInPast,
  notifyBookingViaWhatsApp,
  PublicBookingWhatsAppResult,
  subscribeDateSlotLocksByChair,
  subscribeUpcomingSlotLocks,
  WaitlistWindow,
} from '../lib/bookingService';

interface LiveSlotsPageProps {
  lang: PortalLanguage;
  preselectedServiceId?: string;
  preselectedNotes?: string;
  preselectedBag?: SelectedMenuPayload | null;
  onClearBagSelection?: () => void;
  onOpenAdmin: () => void;
  onBackHome?: () => void;
  onOpenServices?: () => void;
}

type BookingModeTab = 'studio' | 'events';
type EventServicePlace = 'studio' | 'venue';

interface SpecialEventOption {
  id: string;
  name: string;
  chairId: ChairId;
  priceLabel: string;
  estimatedMinutes: number;
  noteHint?: string;
}

const SPECIAL_EVENT_OPTIONS: SpecialEventOption[] = [
  {
    id: 'hd-bridal',
    name: 'HD & Airbrush Bridal Makeup',
    chairId: 'bridal',
    priceLabel: '₹10,000+',
    estimatedMinutes: 180,
    noteHint: '4 AM+ Muhurtham',
  },
  {
    id: 'muhurtham-bridal',
    name: 'Muhurtham Silk Saree Bridal',
    chairId: 'bridal',
    priceLabel: '₹25,000',
    estimatedMinutes: 210,
    noteHint: '4 AM+ Muhurtham',
  },
  {
    id: 'reception-glam',
    name: 'Reception & Engagement Glam',
    chairId: 'bridal',
    priceLabel: '₹15,000+',
    estimatedMinutes: 180,
  },
  {
    id: 'party-event-look',
    name: 'Party Makeover & Saree Draping',
    chairId: 'bridal',
    priceLabel: '₹3,000+',
    estimatedMinutes: 90,
  },
];

const ACADEMY_WHATSAPP_URL = `https://wa.me/918825438080?text=${encodeURIComponent(
  'Hi BE BLUSH Ambur! I would like to enquire about BE BLUSH Beauty Academy courses, syllabus, fees, and upcoming batch dates.'
)}`;

function resolveInitialSelection(preselectedServiceId?: string): {
  mode: BookingModeTab;
  chairId: ChairId;
  studioIds: string[];
  eventId: string | null;
} {
  if (!preselectedServiceId) {
    return { mode: 'studio', chairId: 'salon', studioIds: [], eventId: null };
  }
  const eventMatch = SPECIAL_EVENT_OPTIONS.find((o) => o.id === preselectedServiceId);
  if (eventMatch) {
    return { mode: 'events', chairId: 'bridal', studioIds: [], eventId: eventMatch.id };
  }
  if (preselectedServiceId === 'hydrafacial') {
    return { mode: 'studio', chairId: 'salon', studioIds: ['sk-hydra-facial'], eventId: null };
  }
  if (preselectedServiceId === 'keratin') {
    return { mode: 'studio', chairId: 'salon', studioIds: ['ht-keratin'], eventId: null };
  }
  if (ALL_MENU_SERVICES.some((item) => item.id === preselectedServiceId)) {
    return { mode: 'studio', chairId: 'salon', studioIds: [preselectedServiceId], eventId: null };
  }
  return { mode: 'studio', chairId: 'salon', studioIds: [], eventId: null };
}

function hourToBand(hour: number): DaylightBand {
  if (hour < 9) return 'muhurtham';
  if (hour < 12) return 'morning';
  if (hour < 16) return 'afternoon';
  return 'evening';
}

export const LiveSlotsPage: React.FC<LiveSlotsPageProps> = ({
  lang,
  preselectedServiceId,
  preselectedNotes,
  preselectedBag,
  onClearBagSelection,
  onOpenAdmin,
  onBackHome,
  onOpenServices,
}) => {
  const copy = SITE_COPY[lang];
  const { chromeVisible } = useScrollChromeVisibility();
  const todayStr = getTodayDateString();
  const upcomingDays = useMemo(() => getUpcomingDates(14), []);
  const next7DateStrs = useMemo(() => upcomingDays.slice(0, 7).map((d) => d.dateStr), [upcomingDays]);

  const serviceSectionRef = useRef<HTMLDivElement>(null);
  const dateSectionRef = useRef<HTMLDivElement>(null);
  const slotSectionRef = useRef<HTMLDivElement>(null);
  const detailsSectionRef = useRef<HTMLDivElement>(null);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dualLocks, setDualLocks] = useState<DualChairDateLocks>(createEmptyDualChairLocks());
  const [upcomingLocksByDate, setUpcomingLocksByDate] = useState<Record<string, DualChairDateLocks>>(
    {}
  );
  const [loadingSlots, setLoadingSlots] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string>('');

  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [pendingJumpHour, setPendingJumpHour] = useState<number | null>(null);
  const [bandJumpReq, setBandJumpReq] = useState<{ band: DaylightBand; seq: number } | null>(null);

  const initialSelection = useMemo(
    () => resolveInitialSelection(preselectedServiceId),
    [preselectedServiceId]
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

  // For Special Events: Studio vs Event Venue / Home Address
  const [eventPlace, setEventPlace] = useState<EventServicePlace>('studio');
  const [eventAddress, setEventAddress] = useState<string>('');
  const [sareeDropDate, setSareeDropDate] = useState<string>('');

  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>(preselectedNotes || '');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [confirmedTicket, setConfirmedTicket] = useState<BookingRecord | null>(null);
  const [whatsappResult, setWhatsappResult] = useState<PublicBookingWhatsAppResult | null>(null);
  const [whatsappMode, setWhatsappMode] = useState<'cloud_api' | 'direct_whatsapp'>(
    'direct_whatsapp'
  );

  // Self-service My Booking Modal state
  const [manageModalOpen, setManageModalOpen] = useState<boolean>(false);
  const [managePrefill, setManagePrefill] = useState<{ ref: string; phone: string }>({
    ref: '',
    phone: '',
  });

  // Priority Waitlist inline drawer state
  const [waitlistOpen, setWaitlistOpen] = useState<boolean>(false);
  const [waitlistWindow, setWaitlistWindow] = useState<WaitlistWindow>('any');

  useEffect(() => {
    let active = true;
    fetchPublicWhatsAppMode().then((mode) => {
      if (active) setWhatsappMode(mode);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const resolved = resolveInitialSelection(preselectedServiceId);
    setBookingModeTab(resolved.mode);
    setActiveChair(resolved.chairId);
    setSelectedStudioIds(resolved.studioIds);
    setSelectedEventId(resolved.eventId);
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedNotes !== undefined) {
      setNotes(preselectedNotes);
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
    for (const item of ALL_MENU_SERVICES) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const activeBag = useBagMode && preselectedBag ? preselectedBag : null;
  const selectedStudioItems = useMemo(
    () =>
      selectedStudioIds
        .map((id) => menuLookup.get(id))
        .filter((item): item is EnrichedMenuServiceItem => Boolean(item)),
    [selectedStudioIds, menuLookup]
  );
  const selectedEventOption = useMemo(
    () => SPECIAL_EVENT_OPTIONS.find((opt) => opt.id === selectedEventId) ?? null,
    [selectedEventId]
  );

  const isSpecialEventFlow =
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
        name: lang === 'ta' ? 'சேவையைத் தேர்ந்தெடுக்கவும்' : 'Select a studio service',
        priceLabel: '—',
        estimatedMinutes: 60,
        itemsNote: '',
      };
    }
    const totalPrice = selectedStudioItems.reduce((sum, item) => sum + item.price, 0);
    const totalMins = selectedStudioItems.reduce((sum, item) => sum + item.estimatedMinutes, 0);
    const hasOnwards = selectedStudioItems.some((item) => item.isOnwards);
    const first = selectedStudioItems[0];
    const name =
      selectedStudioItems.length === 1
        ? first.name
        : `${first.name} + ${selectedStudioItems.length - 1} more`;
    return {
      serviceId: selectedStudioItems.length === 1 ? first.id : 'studio-combo',
      name: name.slice(0, 80),
      priceLabel: `₹${totalPrice.toLocaleString('en-IN')}${hasOnwards ? '+' : ''}`,
      estimatedMinutes: Math.min(480, Math.max(15, totalMins)),
      itemsNote:
        selectedStudioItems.length > 1
          ? `Services: ${selectedStudioItems.map((i) => i.name).join(', ')}`
          : '',
    };
  }, [selectedStudioItems, lang]);

  const activeServiceId = activeBag
    ? activeBag.primaryServiceId
    : bookingModeTab === 'studio'
    ? studioSummary.serviceId
    : selectedEventOption?.id ?? 'special-event';

  const activeServiceName = activeBag
    ? activeBag.summaryTitle
    : bookingModeTab === 'studio'
    ? studioSummary.name
    : selectedEventOption?.name ??
      (lang === 'ta' ? 'நிகழ்வு சேவையைத் தேர்ந்தெடுக்கவும்' : 'Select a special event service');

  const activePriceLabel = activeBag
    ? activeBag.estimatedTotalLabel
    : bookingModeTab === 'studio'
    ? studioSummary.priceLabel
    : selectedEventOption?.priceLabel ?? '—';

  const activeEstimatedMinutes = activeBag
    ? activeBag.estimatedMinutes
    : bookingModeTab === 'studio'
    ? studioSummary.estimatedMinutes
    : selectedEventOption?.estimatedMinutes ?? 180;

  const requiredSlots = useMemo(
    () => calculateRequiredSlots(activeEstimatedMinutes),
    [activeEstimatedMinutes]
  );

  // Live dual-chair locks for selectedDate
  useEffect(() => {
    setLoadingSlots(true);
    setStreamError('');
    setSelectedHour(null);
    setHoveredHour(null);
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

  // Single bounded 7-day lock subscription for Smart Next-Open-Slot Finder
  useEffect(() => {
    if (next7DateStrs.length === 0) return;
    const unsub = subscribeUpcomingSlotLocks(
      next7DateStrs[0],
      next7DateStrs[next7DateStrs.length - 1],
      (byDate) => setUpcomingLocksByDate(byDate)
    );
    return () => unsub();
  }, [next7DateStrs]);

  const activeChairLocks = dualLocks[activeChair];
  const activeChairHours = useMemo(() => getHoursForChair(activeChair), [activeChair]);

  useEffect(() => {
    if (pendingJumpHour === null || loadingSlots) return;
    const evalRes = evaluateConsecutiveStartHour(
      selectedDate,
      pendingJumpHour,
      requiredSlots,
      activeChairLocks,
      activeChair
    );
    if (evalRes.available) {
      setSelectedHour(pendingJumpHour);
    }
    setPendingJumpHour(null);
  }, [pendingJumpHour, loadingSlots, selectedDate, requiredSlots, activeChairLocks, activeChair]);

  useEffect(() => {
    if (selectedHour === null) return;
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
    }
  }, [
    activeChairLocks,
    selectedHour,
    selectedDate,
    requiredSlots,
    activeChair,
    copy.booking.errBlockTaken,
    copy.booking.errSlotTaken,
  ]);

  const selectedHours = useMemo(
    () => (selectedHour !== null ? getConsecutiveHours(selectedHour, requiredSlots) : []),
    [selectedHour, requiredSlots]
  );

  const hoveredHours = useMemo(() => {
    if (hoveredHour === null) return [];
    const evalRes = evaluateConsecutiveStartHour(
      selectedDate,
      hoveredHour,
      requiredSlots,
      activeChairLocks,
      activeChair
    );
    return evalRes.available ? evalRes.hours : [];
  }, [hoveredHour, selectedDate, requiredSlots, activeChairLocks, activeChair]);

  const slotSummary = useMemo(() => {
    let freeStarts = 0;
    let held = 0;
    let booked = 0;
    for (const hr of activeChairHours) {
      const evalRes = evaluateConsecutiveStartHour(
        selectedDate,
        hr,
        requiredSlots,
        activeChairLocks,
        activeChair
      );
      if (evalRes.available) freeStarts++;
      const past = isSlotInPast(selectedDate, hr);
      const lock = activeChairLocks[hr];
      if (past || !lock) continue;
      if (lock.status === 'held') held++;
      else booked++;
    }
    return { freeStarts, held, booked };
  }, [selectedDate, activeChairLocks, activeChairHours, requiredSlots, activeChair]);

  const nextOpenSlot = useMemo(
    () => findNextOpenSlot(next7DateStrs, upcomingLocksByDate, activeChair, requiredSlots),
    [next7DateStrs, upcomingLocksByDate, activeChair, requiredSlots]
  );

  const needsVenueAddress = isSpecialEventFlow && eventPlace === 'venue';
  const isGuestReady =
    customerName.trim().length >= 2 &&
    customerPhone.replace(/\D/g, '').length >= 10 &&
    (!needsVenueAddress || eventAddress.trim().length >= 5);

  const progressRatio = confirmedTicket
    ? 1
    : hasServiceSelection && selectedHour !== null && isGuestReady
    ? 0.92
    : hasServiceSelection && selectedHour !== null
    ? 0.75
    : hasServiceSelection
    ? 0.48
    : 0.22;

  const journeySteps = [
    {
      num: 1,
      label: copy.booking.step1,
      done: hasServiceSelection,
      active: !hasServiceSelection && !confirmedTicket,
      ref: serviceSectionRef,
    },
    {
      num: 2,
      label: copy.booking.step2,
      done: Boolean(selectedDate),
      active: false,
      ref: dateSectionRef,
    },
    {
      num: 3,
      label: copy.booking.step3,
      done: selectedHour !== null || Boolean(confirmedTicket),
      active: hasServiceSelection && selectedHour === null && !confirmedTicket,
      ref: slotSectionRef,
    },
    {
      num: 4,
      label: lang === 'ta' ? 'வாட்ஸ்அப் உறுதி' : 'WhatsApp Confirm',
      done: Boolean(confirmedTicket),
      active: hasServiceSelection && selectedHour !== null && !confirmedTicket,
      ref: detailsSectionRef,
    },
  ];

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    const el = ref.current;
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top - 96;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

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
    setSelectedStudioIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setBookingModeTab('studio');
    setActiveChair('salon');
    setEventPlace('studio');
    setSelectedHour(null);
    setFormError('');
  };

  const handleClearStudioServices = () => {
    setSelectedStudioIds([]);
    setSelectedHour(null);
    setFormError('');
  };

  const handleToggleEventOption = (opt: SpecialEventOption) => {
    setSelectedEventId((prev) => (prev === opt.id ? null : opt.id));
    setBookingModeTab('events');
    setActiveChair('bridal');
    setSelectedHour(null);
    setFormError('');
  };

  const handleJumpToNextOpen = () => {
    if (!nextOpenSlot) return;
    setFormError('');
    setWaitlistOpen(false);
    const targetBand = hourToBand(nextOpenSlot.hour);
    setBandJumpReq({ band: targetBand, seq: Date.now() });
    if (nextOpenSlot.date === selectedDate) {
      setSelectedHour(nextOpenSlot.hour);
    } else {
      setPendingJumpHour(nextOpenSlot.hour);
      setSelectedDate(nextOpenSlot.date);
    }
    scrollToSection(slotSectionRef);
  };

  const preBookingWhatsappUrl = useMemo(
    () =>
      buildPreBookingWhatsAppUrl({
        chairId: activeChair,
        serviceName: activeServiceName,
        priceLabel: activePriceLabel,
        date: selectedDate,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes: activeEstimatedMinutes,
        customerName,
      }),
    [
      activeChair,
      activeServiceName,
      activePriceLabel,
      selectedDate,
      selectedHour,
      requiredSlots,
      activeEstimatedMinutes,
      customerName,
    ]
  );

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!hasServiceSelection) {
      setFormError(
        lang === 'ta'
          ? 'முதலில் படி 01-ல் குறைந்தது ஒரு சேவையைத் தேர்ந்தெடுக்கவும்.'
          : 'Please select at least one service in Step 01 before reserving your slot.'
      );
      scrollToSection(serviceSectionRef);
      return;
    }

    if (selectedHour === null) {
      setFormError(copy.booking.errSelectSlot);
      scrollToSection(slotSectionRef);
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
      if (evaluation.reason === 'past') {
        setFormError(copy.booking.errPastSlot);
      } else if (evaluation.reason === 'exceeds_closing') {
        setFormError(
          `This visit requires ${requiredSlots} consecutive hours and extends past 9:00 PM. Please choose an earlier start hour.`
        );
      } else {
        setFormError(requiredSlots > 1 ? copy.booking.errBlockTaken : copy.booking.errSlotTaken);
      }
      return;
    }

    if (customerName.trim().length < 2) {
      setFormError(copy.booking.errName);
      return;
    }

    if (customerPhone.replace(/\D/g, '').length < 10) {
      setFormError(copy.booking.errPhone);
      return;
    }

    if (needsVenueAddress && eventAddress.trim().length < 5) {
      setFormError(
        lang === 'ta'
          ? 'நிகழ்வு / வீட்டு முகவரியை முழுமையாக உள்ளிடவும்.'
          : 'Please enter your Event / Venue address so our artist can reach you on time.'
      );
      return;
    }

    // Compose clean structured notes (within 280 char cap)
    const noteParts: string[] = [];
    if (!activeBag && bookingModeTab === 'studio' && studioSummary.itemsNote) {
      noteParts.push(studioSummary.itemsNote);
    }
    if (isSpecialEventFlow) {
      if (eventPlace === 'venue') {
        noteParts.push(`Venue Visit Address: ${eventAddress.trim()}`);
      } else {
        noteParts.push('Location: At BE BLUSH Studio');
      }
      if (sareeDropDate.trim()) {
        noteParts.push(`Saree Pre-Pleat: ${sareeDropDate.trim()}`);
      }
    }
    if (notes.trim()) {
      noteParts.push(notes.trim());
    }
    const mergedNotes = noteParts.join(' · ').slice(0, 280);

    setSubmitting(true);
    try {
      const booking = await createSlotHold({
        date: selectedDate,
        chairId: activeChair,
        hour: selectedHour,
        slotCount: requiredSlots,
        estimatedMinutes: activeEstimatedMinutes,
        serviceId: activeServiceId,
        serviceName: activeServiceName,
        priceLabel: activePriceLabel,
        customerName,
        customerPhone,
        notes: mergedNotes,
      });

      const waDispatch = await notifyBookingViaWhatsApp(booking, 'booking');

      setConfirmedTicket(booking);
      setWhatsappResult(waDispatch);
      setSelectedHour(null);
      setHoveredHour(null);
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setEventAddress('');
      setSareeDropDate('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to hold slot right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const chairLabel = getChairLabel(activeChair, lang);

  const renderEventCard = (opt: SpecialEventOption) => {
    const isSelected = selectedEventId === opt.id;
    const optSlots = calculateRequiredSlots(opt.estimatedMinutes);
    return (
      <motion.button
        key={opt.id}
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.16, ease: LUXURY_EASE }}
        onClick={() => handleToggleEventOption(opt)}
        aria-pressed={isSelected}
        className={`relative text-left p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
          isSelected
            ? 'bg-[#002823] text-white border-[#d6ad45] shadow-[0_14px_28px_-16px_rgba(0,40,35,0.65)]'
            : 'bg-[#FAF7F4] hover:bg-white border-outline-variant/55 hover:border-[#003b35]/65 text-on-surface'
        }`}
      >
        {isSelected && (
          <motion.span
            layoutId="booking-selected-event-bar"
            transition={LUXURY_SPRING}
            className="absolute top-0 left-0 right-0 h-[2px] bg-[#d6ad45]"
          />
        )}
        <div className="flex items-start justify-between gap-2">
          <span className="font-editorial text-lg font-semibold leading-snug">{opt.name}</span>
          <span
            className={`text-sm font-semibold tabular-nums shrink-0 ${
              isSelected ? 'text-[#e6c770]' : 'text-[#003b35]'
            }`}
          >
            {opt.priceLabel}
          </span>
        </div>
        <div
          className={`flex items-center justify-between gap-2 text-xs tabular-nums ${
            isSelected ? 'text-[#f8f5ec]/78' : 'text-on-surface-variant'
          }`}
        >
          <span>
            {isSelected
              ? 'Selected · Tap again to unselect'
              : `~${formatDurationCompact(opt.estimatedMinutes)}${
                  opt.noteHint ? ` · ${opt.noteHint}` : ''
                }`}
          </span>
          <span className={`font-semibold ${isSelected ? 'text-[#e6c770]' : 'text-[#003b35]'}`}>
            {optSlots === 1 ? '1 hr slot' : `${optSlots} linked hrs`}
          </span>
        </div>
      </motion.button>
    );
  };

  return (
    <div className="w-full porcelain-canvas min-h-screen">
      {/* Compact Editorial Hero with Live Availability + My Booking Button */}
      <EditorialSubPageHero
        size="compact"
        kicker={copy.booking.kicker}
        title={copy.booking.title}
        subtitle={copy.booking.subtitle}
        imageSrc={HOME_IMAGES.heroBackdrop}
        imageAlt="BE BLUSH luxury appointment studio in Krishnapuram, Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={
          onBackHome ??
          (() => {
            window.location.hash = 'home';
          })
        }
        action={
          <div className="flex flex-col sm:flex-row sm:items-stretch gap-2.5">
            <div className="bg-[#001d19]/82 backdrop-blur-md border border-[#d6ad45]/40 px-5 py-3.5 text-xs text-[#f8f5ec]/92 tabular-nums shadow-[0_20px_44px_-22px_rgba(0,15,12,0.7)]">
              <span className="block text-[10px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold mb-1">
                {chairLabel} · {formatPrettyDate(selectedDate)}
              </span>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <motion.span
                  key={`${activeChair}-${selectedDate}-${slotSummary.freeStarts}-${requiredSlots}`}
                  initial={{ opacity: 0.4, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  className="font-semibold text-white text-sm"
                >
                  {slotSummary.freeStarts}{' '}
                  {requiredSlots > 1
                    ? `${requiredSlots}-hr open blocks`
                    : `/ ${activeChairHours.length} ${copy.booking.available}`}
                </motion.span>
                <span aria-hidden="true" className="text-[#d6ad45]/70">
                  ·
                </span>
                <span className="text-[#d8e3db]">
                  {slotSummary.booked + slotSummary.held} reserved
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setManagePrefill({ ref: '', phone: '' });
                setManageModalOpen(true);
              }}
              className="min-h-[48px] px-4 py-3 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs uppercase tracking-[0.15em] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-[0_14px_28px_-14px_rgba(0,15,12,0.6)]"
            >
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>{lang === 'ta' ? 'என் முன்பதிவு' : 'My Booking'}</span>
            </button>
          </div>
        }
      />

      {/* Animated 4-Step Editorial Progress Bar */}
      <div className="w-full bg-white border-b border-outline-variant/45">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10 pt-3.5 pb-3">
          <ol className="grid grid-cols-4 gap-2 sm:gap-5" aria-label="Appointment booking steps">
            {journeySteps.map((st) => (
              <li key={st.num}>
                <button
                  type="button"
                  onClick={() => scrollToSection(st.ref)}
                  className="group w-full text-left flex items-center gap-2 py-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6ad45]"
                >
                  <span
                    className={`w-6 h-6 text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                      st.active
                        ? 'bg-[#003b35] text-[#e6c770]'
                        : st.done
                        ? 'bg-[#f7eccd] text-[#003b35] border border-[#d6ad45]/60'
                        : 'bg-[#FAF7F4] text-on-surface-variant border border-outline-variant/60'
                    }`}
                  >
                    {st.done && !st.active ? (
                      <Check className="w-3.5 h-3.5 text-[#003b35]" />
                    ) : (
                      `0${st.num}`
                    )}
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-medium truncate transition-colors ${
                      st.active
                        ? 'text-[#003b35] font-semibold'
                        : st.done
                        ? 'text-on-surface group-hover:text-[#003b35]'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {st.label}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-2.5 h-[2px] w-full bg-outline-variant/30 overflow-hidden">
            <motion.div
              animate={{ scaleX: progressRatio }}
              transition={{ duration: 0.45, ease: LUXURY_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="h-full w-full bg-gradient-to-r from-[#003b35] via-[#d6ad45] to-[#e6c770]"
            />
          </div>
        </div>
      </div>

      {/* Main Appointment Studio Workbench */}
      <div className="w-full max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10 pt-8 pb-28 md:py-12 lg:py-14">
        <AnimatePresence>
          {confirmedTicket && (
            <BookingConfirmationPass
              lang={lang}
              booking={confirmedTicket}
              whatsappResult={whatsappResult}
              onBookAnother={() => {
                setConfirmedTicket(null);
                setWhatsappResult(null);
              }}
              onOpenManageBooking={(refCode, phone) => {
                setManagePrefill({ ref: refCode, phone });
                setManageModalOpen(true);
              }}
            />
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* Left Column: 01 Two-Option Service Picker -> 02 Date + Next Slot -> 03 Slot Grid */}
          <div className="lg:col-span-7 flex flex-col gap-7">
            {/* STEP 01: Clean 2-Option Booking Selector (Studio Visit vs Special Events & Bridal) */}
            <EditorialReveal>
              <div
                ref={serviceSectionRef}
                className="bg-white border border-outline-variant/50 p-5 sm:p-7 shadow-[0_20px_50px_-34px_rgba(0,40,35,0.12)]"
              >
                {activeBag ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#8c6b1c] font-semibold mb-1.5">
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>01 · {copy.booking.bagSelectionLabel}</span>
                        </p>
                        <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-on-surface leading-tight">
                          {activeBag.summaryTitle}
                        </h2>
                        <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 tabular-nums">
                          {activeBag.selectedCount}{' '}
                          {activeBag.selectedCount === 1 ? 'service' : 'services'} ·{' '}
                          <strong className="text-[#003b35] font-semibold">
                            {activeBag.estimatedTotalLabel}
                          </strong>{' '}
                          · Est. {formatDurationCompact(activeBag.estimatedMinutes)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {onOpenServices && (
                          <button
                            type="button"
                            onClick={onOpenServices}
                            className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8c6b1c] hover:underline cursor-pointer"
                          >
                            Edit Menu
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setUseBagMode(false);
                            setSelectedHour(null);
                            onClearBagSelection?.();
                          }}
                          className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#003b35] hover:underline cursor-pointer"
                        >
                          {copy.booking.switchToSingleService}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-5">
                      <span className="block text-[11px] uppercase tracking-[0.2em] text-[#8c6b1c] font-semibold mb-1">
                        01 · {lang === 'ta' ? 'முன்பதிவு வகையைத் தேர்ந்தெடுக்கவும்' : 'Choose Booking Type'}
                      </span>
                      <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-on-surface leading-tight">
                        {lang === 'ta'
                          ? 'ஸ்டுடியோ சேவையா அல்லது சிறப்பு நிகழ்வா?'
                          : 'How would you like to book today?'}
                      </h2>
                    </div>

                    {/* TWO CLEAR OPTIONS ONLY: Studio Visit vs Special Events & Bridal */}
                    <div
                      role="tablist"
                      aria-label="Booking type"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6"
                    >
                      {(
                        [
                          {
                            id: 'studio' as const,
                            title: lang === 'ta' ? 'ஸ்டுடியோ வருகை' : 'Studio Visit',
                            subtitle:
                              lang === 'ta'
                                ? 'விரைவு & நீண்ட சலூன் சேவைகள் (9 AM – 9 PM)'
                                : 'Quick 1-hr & extended salon rituals · Come to Studio',
                            icon: Scissors,
                          },
                          {
                            id: 'events' as const,
                            title: lang === 'ta' ? 'சிறப்பு நிகழ்வு & மணப்பெண்' : 'Special Events & Bridal',
                            subtitle:
                              lang === 'ta'
                                ? 'ஸ்டுடியோ அல்லது நிகழ்வு முகவரி · 4 AM+ முகூர்த்தம்'
                                : 'Wedding, Muhurtham & Party · Studio or Venue Address',
                            icon: Crown,
                          },
                        ] as const
                      ).map((tab) => {
                        const active = bookingModeTab === tab.id;
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => handleModeSwitch(tab.id)}
                            className={`relative text-left p-4 border transition-colors cursor-pointer overflow-hidden ${
                              active
                                ? 'text-white border-[#d6ad45] shadow-[0_14px_28px_-16px_rgba(0,40,35,0.6)]'
                                : 'bg-[#FAF7F4] hover:bg-white border-outline-variant/60 hover:border-[#003b35] text-on-surface'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="booking-primary-mode-card"
                                transition={LUXURY_SPRING}
                                className="absolute inset-0 bg-[#002823]"
                              />
                            )}
                            <div className="relative z-10 flex items-start gap-3">
                              <span
                                className={`w-9 h-9 flex items-center justify-center shrink-0 border ${
                                  active
                                    ? 'bg-[#d6ad45]/18 border-[#d6ad45]/60 text-[#e6c770]'
                                    : 'bg-white border-outline-variant/60 text-[#003b35]'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </span>
                              <div>
                                <span className="block font-editorial text-xl font-semibold leading-tight">
                                  {tab.title}
                                </span>
                                <span
                                  className={`block text-[11px] mt-1 leading-snug ${
                                    active ? 'text-[#f8f5ec]/80' : 'text-on-surface-variant'
                                  }`}
                                >
                                  {tab.subtitle}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* TAB CONTENT */}
                    <AnimatePresence mode="wait">
                      {bookingModeTab === 'studio' ? (
                        <motion.div
                          key="mode-studio"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: LUXURY_EASE }}
                        >
                          <StudioServicePicker
                            lang={lang}
                            selectedIds={selectedStudioIds}
                            onToggleService={handleToggleStudioService}
                            onClearAll={handleClearStudioServices}
                            onOpenFullMenuPage={onOpenServices}
                          />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="mode-events"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: LUXURY_EASE }}
                          className="space-y-5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {SPECIAL_EVENT_OPTIONS.map(renderEventCard)}
                          </div>

                          {/* Where should we style you? Studio Visit vs Event Venue / Home Address */}
                          <div className="p-4 bg-[#fbf6e9] border border-[#d6ad45]/55 space-y-3">
                            <div>
                              <span className="block text-[10px] uppercase tracking-[0.18em] font-semibold text-[#8c6b1c]">
                                {lang === 'ta' ? 'சேவை இடம்' : 'Event Service Location'}
                              </span>
                              <p className="text-xs text-on-surface mt-0.5">
                                {lang === 'ta'
                                  ? 'ஸ்டுடியோவில் தயாராக விரும்புகிறீர்களா அல்லது உங்கள் நிகழ்வு முகவரிக்கு வர வேண்டுமா?'
                                  : 'Choose whether you will visit our studio or if our artist should travel to your venue/home.'}
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => setEventPlace('studio')}
                                aria-pressed={eventPlace === 'studio'}
                                className={`p-3 border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                                  eventPlace === 'studio'
                                    ? 'bg-[#002823] text-white border-[#d6ad45]'
                                    : 'bg-white text-on-surface border-outline-variant/60 hover:border-[#003b35]'
                                }`}
                              >
                                <Building2
                                  className={`w-4 h-4 shrink-0 ${
                                    eventPlace === 'studio' ? 'text-[#e6c770]' : 'text-[#003b35]'
                                  }`}
                                />
                                <div>
                                  <span className="block text-xs font-semibold">
                                    At BE BLUSH Studio
                                  </span>
                                  <span
                                    className={`block text-[11px] ${
                                      eventPlace === 'studio'
                                        ? 'text-[#f8f5ec]/75'
                                        : 'text-on-surface-variant'
                                    }`}
                                  >
                                    Private Bridal Suite · Ambur
                                  </span>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => setEventPlace('venue')}
                                aria-pressed={eventPlace === 'venue'}
                                className={`p-3 border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                                  eventPlace === 'venue'
                                    ? 'bg-[#002823] text-white border-[#d6ad45]'
                                    : 'bg-white text-on-surface border-outline-variant/60 hover:border-[#003b35]'
                                }`}
                              >
                                <Home
                                  className={`w-4 h-4 shrink-0 ${
                                    eventPlace === 'venue' ? 'text-[#e6c770]' : 'text-[#8c6b1c]'
                                  }`}
                                />
                                <div>
                                  <span className="block text-xs font-semibold">
                                    At My Venue / Home
                                  </span>
                                  <span
                                    className={`block text-[11px] ${
                                      eventPlace === 'venue'
                                        ? 'text-[#f8f5ec]/75'
                                        : 'text-on-surface-variant'
                                    }`}
                                  >
                                    Enter Mandapam / Home address
                                  </span>
                                </div>
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Direct Academy WhatsApp Enquiry (No Slot Booking for Academy) */}
                    <div className="mt-5 pt-4 border-t border-outline-variant/40 text-xs">
                      <div className="p-3 bg-[#FAF7F4] border border-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <span className="inline-flex items-center gap-2 text-on-surface-variant">
                          <GraduationCap className="w-4 h-4 text-[#8c6b1c] shrink-0" />
                          <span>
                            {lang === 'ta'
                              ? 'அகாடமி படிப்பு விசாரணையா? ஸ்லாட் தேவையில்லை — நேரடியாக வாட்ஸ்அப்பில் கேளுங்கள்.'
                              : 'Enquiring about Beauty Academy courses? No slot needed — message us directly.'}
                          </span>
                        </span>
                        <a
                          href={ACADEMY_WHATSAPP_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#003b35] hover:text-[#8c6b1c] whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Academy WhatsApp →</span>
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {/* Animated Duration-to-Slot Grace Visualizer */}
                <div
                  className={`mt-5 px-4 py-3.5 border transition-colors text-xs tabular-nums ${
                    requiredSlots > 1
                      ? 'bg-[#f7eccd]/50 border-[#d6ad45]/65 text-[#002823]'
                      : 'bg-[#FAF7F4] border-outline-variant/50 text-on-surface-variant'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-2 font-semibold text-[#002823]">
                      {requiredSlots > 1 ? (
                        <Link2 className="w-3.5 h-3.5 text-[#8c6b1c]" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-[#003b35]" />
                      )}
                      <span>
                        Est. {formatDurationCompact(activeEstimatedMinutes)} ·{' '}
                        {requiredSlots === 1
                          ? '1 Hourly Slot'
                          : `${requiredSlots} Consecutive Hourly Slots`}
                      </span>
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      15-min grace rule · {chairLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {Array.from({ length: requiredSlots }).map((_, idx) => (
                      <motion.div
                        key={`${requiredSlots}-${idx}`}
                        initial={{ scaleX: 0.4, opacity: 0 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{
                          duration: 0.3,
                          delay: idx * 0.06,
                          ease: LUXURY_EASE,
                        }}
                        style={{ transformOrigin: '0% 50%' }}
                        className={`h-2 flex-1 ${
                          idx === 0
                            ? 'bg-[#003b35]'
                            : 'bg-gradient-to-r from-[#003b35]/85 to-[#d6ad45]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </EditorialReveal>

            {/* STEP 02: Kinetic 14-Day Calendar Ribbon + Smart Next Open Slot */}
            <EditorialReveal delay={0.05}>
              <div
                ref={dateSectionRef}
                className="bg-white border border-outline-variant/50 p-5 sm:p-7 shadow-[0_20px_50px_-34px_rgba(0,40,35,0.12)] space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-[#8c6b1c] font-semibold mb-1">
                      02 · {lang === 'ta' ? 'தேதியைத் தேர்ந்தெடுக்கவும்' : 'Pick Your Date'} ·{' '}
                      {chairLabel}
                    </span>
                    <h2 className="font-editorial text-2xl sm:text-[1.85rem] font-medium text-on-surface leading-tight">
                      {copy.booking.selectDatePrompt}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {formatPrettyDate(selectedDate)} ·{' '}
                      {activeChair === 'bridal'
                        ? '4:00 AM – 9:00 PM (Early Muhurtham unlocked)'
                        : '9:00 AM – 9:00 PM (Parallel Salon Chair)'}
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2 bg-[#FAF7F4] border border-outline-variant/65 hover:border-[#003b35] transition-colors px-3.5 min-h-[42px] text-xs font-semibold text-on-surface cursor-pointer self-start sm:self-auto">
                    <Calendar className="w-4 h-4 text-[#003b35]" />
                    <span className="sr-only">Pick any future appointment date</span>
                    <input
                      type="date"
                      min={todayStr}
                      value={selectedDate}
                      onChange={(e) => {
                        if (e.target.value) setSelectedDate(e.target.value);
                      }}
                      className="bg-transparent focus:outline-none text-xs font-semibold tabular-nums cursor-pointer"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1.5 no-scrollbar">
                  {upcomingDays.map((day) => {
                    const isSelected = selectedDate === day.dateStr;
                    return (
                      <motion.button
                        key={day.dateStr}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedDate(day.dateStr)}
                        aria-pressed={isSelected}
                        className={`relative shrink-0 w-[68px] sm:w-[74px] min-h-[78px] py-2.5 px-2 border text-center transition-colors cursor-pointer tabular-nums overflow-hidden ${
                          isSelected
                            ? 'text-white border-[#d6ad45]'
                            : 'bg-[#FAF7F4] hover:bg-white hover:border-[#003b35]/60 border-outline-variant/55 text-on-surface'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="booking-active-date-pill"
                            transition={LUXURY_SPRING}
                            className="absolute inset-0 bg-[#002823]"
                          />
                        )}
                        <span
                          className={`relative z-10 block text-[10px] uppercase tracking-[0.14em] font-semibold ${
                            isSelected ? 'text-[#e6c770]' : 'text-on-surface-variant'
                          }`}
                        >
                          {day.isToday ? 'Today' : day.weekday}
                        </span>
                        <span className="relative z-10 block font-editorial text-2xl font-medium leading-tight mt-0.5">
                          {day.dayNum}
                        </span>
                        <span
                          className={`relative z-10 block text-[10px] uppercase tracking-wider ${
                            isSelected ? 'text-[#f8f5ec]/80' : 'text-on-surface-variant'
                          }`}
                        >
                          {day.monthShort}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Smart "Next Open Slot" 1-Tap Finder Strip */}
                <div className="pt-1">
                  {nextOpenSlot ? (
                    <div className="px-4 py-3 bg-[#fbf6e9] border border-[#d6ad45]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 tabular-nums">
                      <div className="flex items-start sm:items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#8c6b1c] shrink-0 mt-0.5 sm:mt-0" />
                        <div className="text-xs text-[#002823]">
                          <span className="uppercase tracking-[0.14em] text-[10px] font-semibold text-[#8c6b1c] block">
                            Smart Next Open Slot · {chairLabel}
                          </span>
                          <span className="font-semibold">
                            {nextOpenSlot.isToday ? 'Today' : formatPrettyDate(nextOpenSlot.date)} ·{' '}
                            {formatSlotRange(nextOpenSlot.hour, nextOpenSlot.slotCount)}
                            {nextOpenSlot.isMuhurtham ? ' (Early Muhurtham)' : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleJumpToNextOpen}
                        className="min-h-[38px] px-4 py-1.5 bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0"
                      >
                        <span>Jump &amp; Select</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="px-4 py-3 bg-[#FAF7F4] border border-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <span className="text-on-surface-variant">
                        High demand across the next 7 days on {chairLabel}. Join our Priority
                        Waitlist for instant WhatsApp cancellation alerts.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setWaitlistWindow('any');
                          setWaitlistOpen(true);
                        }}
                        className="min-h-[38px] px-4 py-1.5 bg-[#002823] text-[#e6c770] text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <BellPlus className="w-3.5 h-3.5" />
                        <span>Join Waitlist</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </EditorialReveal>

            {/* STEP 03: Motion-Rich Daylight Band Slot Grid (with Bridal 4AM-8AM Muhurtham) */}
            <EditorialReveal delay={0.08}>
              <div ref={slotSectionRef} className="space-y-4">
                <SlotTimeGrid
                  lang={lang}
                  chairId={activeChair}
                  selectedDate={selectedDate}
                  slotLocks={activeChairLocks}
                  loadingSlots={loadingSlots}
                  streamError={streamError}
                  requiredSlots={requiredSlots}
                  selectedHour={selectedHour}
                  selectedHours={selectedHours}
                  hoveredHours={hoveredHours}
                  externalBandRequest={bandJumpReq}
                  onSelectHour={(hour) => {
                    setFormError('');
                    setSelectedHour(hour);
                  }}
                  onHoverHour={setHoveredHour}
                  onJumpToDetails={() => scrollToSection(detailsSectionRef)}
                  onOpenWaitlist={(prefWin) => {
                    setWaitlistWindow(prefWin);
                    setWaitlistOpen(true);
                  }}
                />

                <AnimatePresence>
                  {waitlistOpen && (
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
                  )}
                </AnimatePresence>
              </div>
            </EditorialReveal>
          </div>

          {/* Right Column: STEP 04 — Luxury Concierge Summary + Guest / Venue Details Form */}
          <div
            ref={detailsSectionRef}
            className={`lg:col-span-5 lg:sticky transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              chromeVisible ? 'lg:top-24' : 'lg:top-6'
            }`}
          >
            <EditorialReveal delay={0.1}>
              <div className="bg-white border border-outline-variant/55 overflow-hidden shadow-[0_28px_64px_-30px_rgba(0,40,35,0.18)]">
                {/* Deep Emerald Live Booking Preview Header */}
                <div
                  className="relative px-6 sm:px-7 py-6 bg-[#002823] text-white border-b border-[#d6ad45]/35"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 88% 12%, rgba(214,173,69,0.16) 0%, rgba(0,40,35,0) 58%)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-[#e6c770] font-semibold">
                      04 · Live Reservation Summary
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.16em] text-[#b7c7b5] font-semibold">
                      {isSpecialEventFlow
                        ? eventPlace === 'venue'
                          ? 'Venue Visit'
                          : 'Bridal Suite'
                        : 'Studio Visit'}
                    </span>
                  </div>
                  <h2 className="font-editorial text-2xl sm:text-[1.8rem] font-medium text-white leading-tight">
                    {copy.booking.enterDetailsPrompt}
                  </h2>

                  <div className="mt-4 pt-4 border-t border-white/12 space-y-2.5 text-xs tabular-nums">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[#f8f5ec]/75 truncate">{activeServiceName}</span>
                      <span className="font-semibold text-[#e6c770] shrink-0">
                        {activePriceLabel}
                      </span>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${activeChair}-${selectedDate}-${selectedHour ?? 'none'}-${requiredSlots}`}
                        initial={{ opacity: 0.35, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: LUXURY_EASE }}
                        className="flex items-center justify-between gap-2 pt-1"
                      >
                        <span className="inline-flex items-center gap-1.5 text-white font-semibold">
                          {requiredSlots > 1 ? (
                            <Link2 className="w-3.5 h-3.5 text-[#e6c770] shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-[#e6c770] shrink-0" />
                          )}
                          <span>
                            {selectedHour !== null
                              ? `${formatPrettyDate(selectedDate)} · ${formatSlotRange(
                                  selectedHour,
                                  requiredSlots
                                )}`
                              : `${formatPrettyDate(selectedDate)} · Select a time slot`}
                          </span>
                        </span>
                      </motion.div>
                    </AnimatePresence>

                    <div className="pt-1 flex items-center justify-between text-[11px] text-[#d8e3db]/85">
                      <span>No Advance Fee · Pay at Studio</span>
                      <span>Free reschedule up to 2h before</span>
                    </div>
                  </div>
                </div>

                {/* Guest Details Form */}
                <div className="p-6 sm:p-7">
                  <form onSubmit={handleHoldSubmit} className="space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="slot-name"
                        className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface mb-1.5"
                      >
                        {copy.booking.fullNameLabel}
                      </label>
                      <input
                        id="slot-name"
                        type="text"
                        required
                        maxLength={80}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={copy.booking.fullNamePlaceholder}
                        className="w-full min-h-[46px] px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="slot-phone"
                        className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface mb-1.5"
                      >
                        {copy.booking.phoneLabel}
                      </label>
                      <input
                        id="slot-phone"
                        type="tel"
                        required
                        maxLength={16}
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder={copy.booking.phonePlaceholder}
                        className="w-full min-h-[46px] px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors tabular-nums"
                      />
                      <span className="block text-[11px] text-on-surface-variant mt-1">
                        {whatsappMode === 'cloud_api'
                          ? 'Confirmation & 24h/2h reminders will be sent via WhatsApp API.'
                          : copy.booking.phoneHelper}
                      </span>
                    </div>

                    {/* Special Event Venue Address (Required when Venue Visit is chosen) + Saree Pre-Pleat */}
                    {isSpecialEventFlow && (
                      <div className="p-4 bg-[#fbf6e9] border border-[#d6ad45]/60 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[#8c6b1c]">
                            {eventPlace === 'venue'
                              ? 'Event / Venue Address (Required)'
                              : 'Special Event Studio Details'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEventPlace((prev) => (prev === 'studio' ? 'venue' : 'studio'))
                            }
                            className="text-[11px] font-semibold text-[#003b35] hover:underline cursor-pointer"
                          >
                            {eventPlace === 'venue' ? 'Switch to Studio' : 'Need Venue Visit?'}
                          </button>
                        </div>

                        {eventPlace === 'venue' && (
                          <div>
                            <label
                              htmlFor="event-address"
                              className="block text-[11px] font-semibold text-on-surface mb-1"
                            >
                              Full Event / Mandapam / Home Address *
                            </label>
                            <textarea
                              id="event-address"
                              rows={2}
                              required
                              maxLength={160}
                              value={eventAddress}
                              onChange={(e) => setEventAddress(e.target.value)}
                              placeholder="Enter Mandapam / Hotel / Home street address & landmark in Ambur or nearby town"
                              className="w-full px-3 py-2 bg-white border border-[#d6ad45]/75 text-xs text-on-surface focus:outline-none focus:border-[#003b35] resize-none"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="saree-drop"
                            className="block text-[11px] font-medium text-on-surface mb-1"
                          >
                            Saree Pre-Pleat Drop-Off (Optional)
                          </label>
                          <input
                            id="saree-drop"
                            type="text"
                            maxLength={50}
                            value={sareeDropDate}
                            onChange={(e) => setSareeDropDate(e.target.value)}
                            placeholder="e.g., 1 day before at 4 PM"
                            className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-outline-variant/65 text-xs text-on-surface focus:outline-none focus:border-[#003b35]"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="slot-notes"
                          className="text-[11px] uppercase tracking-[0.16em] font-semibold text-on-surface"
                        >
                          {copy.booking.notesLabel}
                        </label>
                        <span className="text-[11px] text-on-surface-variant tabular-nums">
                          {notes.length} / 160
                        </span>
                      </div>
                      <textarea
                        id="slot-notes"
                        rows={2}
                        maxLength={160}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={copy.booking.notesPlaceholder}
                        className="w-full px-4 py-2.5 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-[#003b35] focus:bg-white transition-colors resize-none"
                      />
                    </div>

                    <AnimatePresence>
                      {formError && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: LUXURY_EASE }}
                          role="alert"
                          className="p-3 bg-error-container text-error text-xs font-medium flex items-start gap-2 border border-error/25"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{formError}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.button
                      type="submit"
                      whileHover={submitting || selectedHour === null ? undefined : { y: -1.5 }}
                      whileTap={submitting || selectedHour === null ? undefined : { scale: 0.985 }}
                      transition={{ duration: 0.16, ease: LUXURY_EASE }}
                      disabled={submitting || selectedHour === null}
                      className="luxury-gold-cta w-full min-h-[52px] py-3.5 px-6 bg-[#d6ad45] hover:bg-[#c59b34] disabled:opacity-45 disabled:cursor-not-allowed text-[#002823] text-xs uppercase tracking-[0.16em] font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          <span>{copy.booking.lockingCta}</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          <span>
                            {requiredSlots > 1
                              ? `Reserve ${requiredSlots} Slots & WhatsApp`
                              : whatsappMode === 'cloud_api'
                              ? 'Reserve & Auto-Send WhatsApp'
                              : 'Reserve & Send on WhatsApp'}
                          </span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </>
                      )}
                    </motion.button>

                    <a
                      href={preBookingWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group w-full min-h-[46px] py-2.5 px-4 bg-[#FAF7F4] hover:bg-[#003b35] border border-outline-variant/65 hover:border-[#003b35] text-on-surface hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#003b35] group-hover:text-[#e6c770] shrink-0" />
                      <span>
                        {lang === 'ta'
                          ? 'நேரடியாக வாட்ஸ்அப்பில் கேட்க'
                          : 'Quick Book / Ask on WhatsApp'}
                      </span>
                    </a>

                    <p className="text-[11px] text-on-surface-variant leading-relaxed flex items-start gap-1.5 pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#003b35] shrink-0 mt-0.5" />
                      <span>
                        No advance fee required — pay at studio. Reschedule or cancel online up to
                        2 hours before your slot using your booking reference.
                      </span>
                    </p>
                  </form>

                  <div className="mt-6 pt-5 border-t border-outline-variant/45 flex flex-wrap items-center justify-between gap-3 text-xs text-on-surface-variant">
                    <button
                      type="button"
                      onClick={() => {
                        setManagePrefill({ ref: '', phone: '' });
                        setManageModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#8c6b1c] hover:text-[#003b35] transition-colors cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      <span>Manage / Reschedule</span>
                    </button>
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#003b35] transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#003b35] shrink-0" />
                      <span>S.K. Road</span>
                    </a>
                    <button
                      type="button"
                      onClick={onOpenAdmin}
                      className="text-[#003b35] text-[11px] uppercase tracking-[0.14em] font-semibold hover:underline cursor-pointer"
                    >
                      {copy.booking.ownerPortalLink} →
                    </button>
                  </div>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </div>

      {/* Self-Service My Booking Lookup, Reschedule & Cancel Modal */}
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
