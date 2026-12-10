import React from 'react';
import { motion } from 'motion/react';
import { CalendarCheck, MessageCircle } from 'lucide-react';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';

interface MobileBottomNavProps {
  lang: PortalLanguage;
  onOpenBooking: () => void;
}

/**
 * Compact mobile-only sticky bottom action bar (Book Now + WhatsApp).
 * Height stays <= 60px so combined mobile header + bar respects the 15% sticky cap.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  lang,
  onOpenBooking,
}) => {
  const copy = SITE_COPY[lang];

  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#002b26]/96 backdrop-blur-lg border-t border-[#d6ad45]/25 px-3 py-2 shadow-[0_-6px_20px_rgba(0,18,16,0.28)]"
      role="region"
      aria-label="Quick booking actions"
    >
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenBooking}
          className="luxury-gold-cta min-h-[44px] px-4 py-2 rounded-full bg-[#d6ad45] active:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
        >
          <CalendarCheck className="w-4 h-4 shrink-0" />
          <span>{copy.nav.bookNow}</span>
        </motion.button>

        <motion.a
          whileTap={{ scale: 0.97 }}
          href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20book%20an%20appointment."
          target="_blank"
          rel="noreferrer"
          className="min-h-[44px] px-4 py-2 rounded-full bg-[#003b35] border border-[#b7c7b5]/50 active:border-[#d6ad45] text-[#f8f5ec] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 text-[#d6ad45] shrink-0" />
          <span>{copy.nav.whatsapp}</span>
        </motion.a>
      </div>
    </div>
  );
};

