import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, CalendarCheck, MessageCircle, PhoneCall } from 'lucide-react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';

interface MobileBottomNavProps {
  lang: PortalLanguage;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
}

const WHATSAPP_BY_ROUTE: Partial<Record<AppRoute, string>> = {
  bridal:
    'Hi BE BLUSH, I would like to enquire about Bridal Makeup packages and Muhurtham dates.',
  academy:
    'Hi BE BLUSH, I would like details about BE BLUSH Pro Beauty Academy courses and batch timings.',
  services:
    'Hi BE BLUSH, I am viewing your 115+ salon rate card and would like a service recommendation.',
  gallery:
    'Hi BE BLUSH, I loved your bridal lookbook and would like to enquire about a similar look.',
  contact:
    'Hi BE BLUSH, I need directions or assistance for visiting your S.K. Road, Ambur studio.',
};

/**
 * Compact mobile-only sticky bottom lead bar (Call + Context-Aware WhatsApp + Book Slot / 115+ Menu).
 * Hidden on internal admin/portal views so management forms remain unobstructed.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  lang,
  currentRoute,
  onNavigate,
  onOpenBooking,
}) => {
  const { chromeVisible } = useScrollChromeVisibility();

  if (
    currentRoute === 'admin' ||
    currentRoute === 'onboarding' ||
    currentRoute === 'review'
  ) {
    return null;
  }

  const copy = SITE_COPY[lang];
  const whatsappText =
    WHATSAPP_BY_ROUTE[currentRoute] ??
    'Hi BE BLUSH, I would like to book an appointment at your Krishnapuram, Ambur studio.';
  const whatsappHref = `https://wa.me/918825438080?text=${encodeURIComponent(whatsappText)}`;
  const isOnSlots = currentRoute === 'slots';

  return (
    <div
      aria-hidden={!chromeVisible}
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 transform-gpu transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] bg-[#002823]/96 backdrop-blur-lg border-t border-[#d6ad45]/30 px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,18,16,0.34)] ${
        chromeVisible ? 'translate-y-0' : 'translate-y-[115%] pointer-events-none'
      }`}
      role="region"
      aria-label="Quick booking and studio contact actions"
    >
      <div className="grid grid-cols-12 gap-2 max-w-md mx-auto">
        <motion.a
          whileTap={{ scale: 0.96 }}
          href="tel:+918825438080"
          aria-label="Call BE BLUSH Studio at +91 88254 38080"
          className="col-span-3 min-h-[44px] px-2 py-2 bg-[#003b35] border border-[#b7c7b5]/40 active:border-[#d6ad45] text-[#f8f5ec] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <PhoneCall className="w-3.5 h-3.5 text-[#d6ad45] shrink-0" />
          <span>{lang === 'ta' ? 'அழைக்க' : 'Call'}</span>
        </motion.a>

        <motion.a
          whileTap={{ scale: 0.96 }}
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="col-span-4 min-h-[44px] px-2.5 py-2 bg-[#003b35] border border-[#b7c7b5]/40 active:border-[#d6ad45] text-[#f8f5ec] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#d6ad45] shrink-0" />
          <span>{copy.nav.whatsapp}</span>
        </motion.a>

        {isOnSlots ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigate('services')}
            className="col-span-5 luxury-gold-cta min-h-[44px] px-3 py-2 bg-[#d6ad45] active:bg-[#c59b34] text-[#003b35] text-xs font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'ta' ? '115+ பட்டியல்' : '115+ Menu'}</span>
          </motion.button>
        ) : (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onOpenBooking}
            className="col-span-5 luxury-gold-cta min-h-[44px] px-3 py-2 bg-[#d6ad45] active:bg-[#c59b34] text-[#003b35] text-xs font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shadow-xs"
          >
            <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.nav.bookNow}</span>
          </motion.button>
        )}
      </div>
    </div>
  );
};
