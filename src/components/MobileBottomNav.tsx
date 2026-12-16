import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck, MessageCircle } from 'lucide-react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';
import { useStudioSettings } from '../lib/studioSettings';
import { LUXURY_EASE } from './EditorialMotion';

interface MobileBottomNavProps {
  lang: PortalLanguage;
  currentRoute: AppRoute;
  hasBagItems?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
}

const WHATSAPP_BY_ROUTE: Partial<Record<AppRoute, string>> = {
  bridal:
    'Hi BE BLUSH, I would like to enquire about Bridal Makeup packages and 4:00 AM Muhurtham dates.',
  academy:
    'Hi BE BLUSH, I would like details about BE BLUSH Beauty Academy courses, fees, and upcoming batch dates.',
  services:
    'Hi BE BLUSH, I am viewing your 115+ salon services and would like a recommendation.',
  gallery:
    'Hi BE BLUSH, I loved your bridal lookbook and would like to enquire about a similar look.',
  contact:
    'Hi BE BLUSH, I need directions or assistance for visiting your S.K. Road, Ambur studio.',
};

/**
 * Shared Deep Forest Emerald (#062619) Mobile Sticky Bottom Action Bar (md:hidden)
 * Hidden automatically on the booking/admin routes and whenever the user has services in their Bag.
 * Slides away smoothly when scrolling down and reappears on scroll up.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  lang,
  currentRoute,
  hasBagItems = false,
  onOpenBooking,
}) => {
  const studioSettings = useStudioSettings();
  const { chromeVisible } = useScrollChromeVisibility();

  const isExcludedRoute =
    currentRoute === 'admin' ||
    currentRoute === 'onboarding' ||
    currentRoute === 'review' ||
    currentRoute === 'slots';

  if (isExcludedRoute) {
    return null;
  }

  const shouldRender = !hasBagItems;
  const whatsappText =
    WHATSAPP_BY_ROUTE[currentRoute] ??
    'Hi BE BLUSH Ambur, I would like to book an appointment or enquire about services.';
  const whatsappHref = `https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          key="mobile-bottom-nav"
          initial={{ y: '115%', opacity: 0 }}
          animate={{
            y: chromeVisible ? 0 : '115%',
            opacity: chromeVisible ? 1 : 0,
          }}
          exit={{ y: '115%', opacity: 0 }}
          transition={{ duration: 0.28, ease: LUXURY_EASE }}
          className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#062619]/98 backdrop-blur-md border-t border-[#D4AF37]/40 px-3 pt-2 pb-[max(0.55rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_rgba(0,0,0,0.45)] will-change-transform ${
            chromeVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
          role="region"
          aria-label="Quick booking and WhatsApp actions"
          aria-hidden={!chromeVisible}
        >
          <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenBooking()}
              className="metallic-gold-btn luxury-gold-cta min-h-[44px] px-3 py-2 rounded-sm text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ta' ? 'நேரம் முன்பதிவு' : 'BOOK LIVE SLOT'}</span>
            </motion.button>

            <motion.a
              whileTap={{ scale: 0.98 }}
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp BE BLUSH at ${studioSettings.phonePrimary}`}
              className="min-h-[44px] px-3 py-2 rounded-sm bg-[#167A4B] active:bg-[#12643D] border border-[#4AD991]/50 text-white text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-white shrink-0" />
              <span>{lang === 'ta' ? 'வாட்ஸ்அப்' : 'WHATSAPP'}</span>
            </motion.a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
