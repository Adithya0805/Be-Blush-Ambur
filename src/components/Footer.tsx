import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Phone, MessageCircle, Camera, Clock, X } from 'lucide-react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { formatHourLabel } from '../lib/bookingRules';
import { formatChairWindowLabel, toTelHref, useStudioSettings } from '../lib/studioSettings';
import { BeBlushOfficialLogo } from './BeBlushOfficialLogo';
import { LUXURY_EASE } from './EditorialMotion';

interface FooterProps {
  lang: PortalLanguage;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
}

/**
 * Shared Deep Forest Emerald (#062619) Customer-Only Footer matching Homepage.
 * Zero internal admin/staff/onboarding/replay links.
 */
export const Footer: React.FC<FooterProps> = ({
  lang,
  onNavigate,
  onOpenBooking,
}) => {
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    if (!policyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPolicyModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [policyModal]);

  const handleLink = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  const navItems: Array<{ route: AppRoute; label: string; href: string }> = [
    { route: 'home', label: lang === 'ta' ? 'முகப்பு' : 'HOME', href: '#home' },
    { route: 'services', label: lang === 'ta' ? 'சேவைகள்' : 'SERVICES', href: '#services' },
    { route: 'bridal', label: lang === 'ta' ? 'மணப்பெண்' : 'BRIDAL', href: '#bridal' },
    { route: 'academy', label: lang === 'ta' ? 'அகாடமி' : 'ACADEMY', href: '#academy' },
    { route: 'gallery', label: lang === 'ta' ? 'படத்தொகுப்பு' : 'GALLERY', href: '#gallery' },
    { route: 'contact', label: lang === 'ta' ? 'தொடர்பு' : 'CONTACT', href: '#contact' },
  ];

  const studioSettings = useStudioSettings();
  const tagline =
    lang === 'ta'
      ? studioSettings.taglineTa ||
        'ஆம்பூரின் மையத்தில் தென்னிந்திய மணப்பெண் ஒப்பனை, கொரியன் சருமப் பராமரிப்பு, கெராட்டின் கூந்தல் சிகிச்சை மற்றும் அழகுக்கலை கல்வி.'
      : studioSettings.taglineEn ||
        'South Indian bridal artistry, Korean glass-skin facials, Keratin hair care, and certified beauty education in the heart of Ambur.';

  return (
    <footer className="w-full bg-[#062619] text-[#FDFBF7] pt-14 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-12 border-t border-[#D4AF37]/30">
      <div className="max-w-[1260px] mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#D4AF37]/20">
          {/* Official Brand Logo & Socials */}
          <div className="md:col-span-4 flex flex-col items-start">
            <a
              href="#home"
              onClick={(e) => handleLink(e, 'home')}
              aria-label="BE BLUSH Professional Beauty Salon & Academy"
              className="mb-4"
            >
              <BeBlushOfficialLogo variant="footer" />
            </a>
            <p className="text-sm text-[#FDFBF7]/75 leading-relaxed max-w-xs mb-5">
              {tagline}
            </p>
            <div className="flex items-center gap-5">
              <a
                href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                  'Hi BE BLUSH Ambur, I would like to enquire about services or book a slot.'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#E5C158] hover:text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{lang === 'ta' ? 'வாட்ஸ்அப்' : 'WHATSAPP'}</span>
              </a>
              {studioSettings.instagramUrl && studioSettings.instagramHandle && (
                <a
                  href={studioSettings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FDFBF7]/80 hover:text-[#E5C158] transition-colors"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>{studioSettings.instagramHandle}</span>
                </a>
              )}
            </div>
          </div>

          {/* Customer Navigation Links Only */}
          <div className="md:col-span-3 flex flex-col">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E5C158] mb-4">
              {lang === 'ta' ? 'வழிகாட்டி' : 'EXPLORE'}
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              {navItems.map((item) => (
                <li key={item.route}>
                  <a
                    href={item.href}
                    onClick={(e) => handleLink(e, item.route)}
                    className="text-[#FDFBF7]/82 hover:text-[#E5C158] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="text-[#E5C158] hover:text-white font-medium transition-colors text-left cursor-pointer"
                >
                  {lang === 'ta' ? 'நேரடி முன்பதிவு' : 'BOOK ONLINE'}
                </button>
              </li>
            </ul>
          </div>

          {/* Address, Working Hours & Clickable Phones */}
          <div className="md:col-span-5 flex flex-col">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#E5C158] mb-4">
              {lang === 'ta' ? 'தொடர்பு & முகவரி' : 'CONTACT & LOCATION'}
            </h3>
            <div className="flex flex-col gap-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E5C158] shrink-0 mt-0.5" />
                <a
                  href={studioSettings.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#FDFBF7]/88 hover:text-[#E5C158] transition-colors"
                >
                  {studioSettings.addressLine}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#E5C158] shrink-0 mt-0.5" />
                <div className="text-[#FDFBF7]/84 tabular-nums leading-relaxed">
                  <div>
                    {lang === 'ta'
                      ? `திங்கள் – ஞாயிறு: ${formatChairWindowLabel(
                          studioSettings.salonOpenHour,
                          studioSettings.salonCloseHour
                        )}`
                      : `Mon – Sun: ${formatChairWindowLabel(
                          studioSettings.salonOpenHour,
                          studioSettings.salonCloseHour
                        )}`}
                  </div>
                  <div className="text-[#E5C158]/90 text-xs mt-0.5">
                    {lang === 'ta'
                      ? `மணப்பெண் முகூர்த்தம்: ${formatHourLabel(
                          studioSettings.bridalOpenHour
                        )} முதல் (முன்பதிவு)`
                      : `Bridal Muhurtham: From ${formatHourLabel(
                          studioSettings.bridalOpenHour
                        )} (By Reservation)`}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#E5C158] shrink-0 mt-0.5" />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                  <a
                    href={toTelHref(studioSettings.phonePrimary)}
                    className="text-[#FDFBF7]/92 hover:text-[#E5C158] font-medium transition-colors"
                  >
                    {studioSettings.phonePrimary}
                  </a>
                  {studioSettings.phoneSecondary && (
                    <a
                      href={toTelHref(studioSettings.phoneSecondary)}
                      className="text-[#FDFBF7]/92 hover:text-[#E5C158] font-medium transition-colors"
                    >
                      {studioSettings.phoneSecondary}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Bottom Legal Row */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FDFBF7]/65">
          <p className="text-center sm:text-left">
            {lang === 'ta'
              ? '© 2026 BE BLUSH தொழில்முறை அழகு நிலையம் & அகாடமி. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.'
              : '© 2026 BE BLUSH Professional Beauty Salon & Academy. All rights reserved.'}
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setPolicyModal('privacy')}
              className="hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              {lang === 'ta' ? 'தனியுரிமைக் கொள்கை' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('terms')}
              className="hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              {lang === 'ta' ? 'சேவை விதிமுறைகள்' : 'Terms of Service'}
            </button>
          </div>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {policyModal && (
              <motion.div
                key={policyModal}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-[95] bg-[#041810]/75 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => setPolicyModal(null)}
                role="dialog"
                aria-modal="true"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  className="bg-[#FAF8F4] text-[#13221B] rounded-sm max-w-md w-full p-6 shadow-2xl border border-[#D4AF37]/45"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-serif-display text-xl font-semibold text-[#13221B]">
                      {policyModal === 'privacy'
                        ? lang === 'ta'
                          ? 'தனியுரிமைக் கொள்கை'
                          : 'Privacy Policy'
                        : lang === 'ta'
                          ? 'சேவை விதிமுறைகள்'
                          : 'Terms of Service'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPolicyModal(null)}
                      aria-label="Close policy dialog"
                      className="w-9 h-9 rounded-sm hover:bg-[#EFE9DA] flex items-center justify-center text-[#4E5852] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-[#4E5852] leading-relaxed mb-5">
                    {policyModal === 'privacy'
                      ? 'BE BLUSH Professional Beauty Salon & Academy collects your contact details solely to coordinate salon appointments, bridal consultations, and beauty academy admissions at our Krishnapuram, Ambur studio. We do not sell or share client information with third parties.'
                      : 'Live slot bookings hold your selected hour with pay-at-studio terms (₹0 advance). Bridal Muhurtham slots from 4:00 AM and academy batches are confirmed directly with BE BLUSH Ambur.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPolicyModal(null)}
                    className="w-full min-h-[44px] py-2.5 rounded-sm bg-[#062619] text-[#FDFBF7] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#0B3524] transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </footer>
  );
};
