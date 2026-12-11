import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Phone, MessageCircle, Camera, X, Sparkles } from 'lucide-react';
import { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { BrandLogo } from './BrandLogo';
import { EditorialReveal, LUXURY_EASE } from './EditorialMotion';

interface FooterProps {
  lang: PortalLanguage;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
  onReplayIntro?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  lang,
  onNavigate,
  onOpenBooking,
  onReplayIntro,
}) => {
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);
  const copy = SITE_COPY[lang];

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

  return (
    <footer className="w-full emerald-luxury-surface text-[#f8f5ec] pt-16 pb-24 md:pb-12 border-t border-[#d6ad45]/25">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
        <EditorialReveal>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#d6ad45]/20">
          {/* Official Brand Logo & Description */}
          <div className="lg:col-span-4 flex flex-col items-start pr-0 lg:pr-6">
            <a
              href="#home"
              onClick={(e) => handleLink(e, 'home')}
              className="mb-4 inline-block focus-visible:outline-2 focus-visible:outline-[#d6ad45] rounded-md"
            >
              <BrandLogo variant="footer" />
            </a>
            <p className="text-sm text-[#f8f5ec]/80 leading-relaxed mb-4 max-w-sm">
              {copy.footer.description}
            </p>
            <p className="text-xs font-medium text-[#b7c7b5] tracking-wide">
              S.K. Road, Krishnapuram · Ambur, Tamil Nadu 635802
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 flex flex-col">
            <h4 className="font-serif-display text-base font-semibold text-[#d6ad45] mb-4">
              {copy.footer.quickLinksTitle}
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <a
                  href="#home"
                  onClick={(e) => handleLink(e, 'home')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.home}
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => handleLink(e, 'about')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.about}
                </a>
              </li>
              <li>
                <a
                  href="#services"
                  onClick={(e) => handleLink(e, 'services')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.services}
                </a>
              </li>
              <li>
                <a
                  href="#bridal"
                  onClick={(e) => handleLink(e, 'bridal')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.bridal}
                </a>
              </li>
              <li>
                <a
                  href="#gallery"
                  onClick={(e) => handleLink(e, 'gallery')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.gallery}
                </a>
              </li>
            </ul>
          </div>

          {/* Services, Academy & Preserved Portals */}
          <div className="lg:col-span-3 flex flex-col">
            <h4 className="font-serif-display text-base font-semibold text-[#d6ad45] mb-4">
              {copy.footer.servicesTitle}
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <a
                  href="#academy"
                  onClick={(e) => handleLink(e, 'academy')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.academy}
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => handleLink(e, 'contact')}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  {copy.nav.contact}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors text-left cursor-pointer"
                >
                  {copy.nav.bookAppointment}
                </button>
              </li>
              <li className="pt-2 border-t border-white/10">
                <a
                  href="#admin"
                  onClick={(e) => handleLink(e, 'admin')}
                  className="text-[#b7c7b5] hover:text-[#d6ad45] transition-colors text-xs font-medium"
                >
                  {copy.nav.adminPortal}
                </a>
              </li>
              <li>
                <a
                  href="#onboarding"
                  onClick={(e) => handleLink(e, 'onboarding')}
                  className="text-[#b7c7b5] hover:text-[#d6ad45] transition-colors text-xs font-medium"
                >
                  {copy.nav.clientOnboarding}
                </a>
              </li>
              <li>
                <a
                  href="#review"
                  onClick={(e) => handleLink(e, 'review')}
                  className="text-[#b7c7b5] hover:text-[#d6ad45] transition-colors text-xs font-medium"
                >
                  {copy.nav.teamReview}
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Working Hours */}
          <div className="lg:col-span-3 flex flex-col">
            <h4 className="font-editorial text-lg font-semibold text-[#d6ad45] tracking-wide mb-4">
              {copy.footer.contactTitle}
            </h4>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#d6ad45] shrink-0 mt-1" />
                <a
                  href="https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                >
                  S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#d6ad45] shrink-0 mt-1" />
                <div className="flex flex-col gap-1 tabular-nums">
                  <a
                    href="tel:+918825438080"
                    className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                  >
                    +91 88254 38080
                  </a>
                  <a
                    href="tel:+919344348207"
                    className="text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors"
                  >
                    +91 93443 48207
                  </a>
                </div>
              </div>
              <div className="pt-2 border-t border-white/10 text-xs text-[#b7c7b5] space-y-1 tabular-nums">
                <p>
                  <span className="text-[#f8f5ec]/90 font-medium">
                    {lang === 'ta' ? 'திங்கள் – ஞாயிறு:' : 'Mon – Sun:'}
                  </span>{' '}
                  9:00 AM – 9:00 PM
                </p>
                <p>
                  <span className="text-[#f8f5ec]/90 font-medium">
                    {lang === 'ta' ? 'முகூர்த்தம்:' : 'Muhurtham Bridal:'}
                  </span>{' '}
                  {lang === 'ta' ? 'காலை 4:00 AM முதல்' : 'From 4:00 AM (Pre-booked)'}
                </p>
              </div>
              <div className="flex items-center gap-5 pt-2">
                <a
                  href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20your%20services."
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d6ad45] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{copy.nav.whatsapp}</span>
                </a>
                <a
                  href="https://www.instagram.com/beblush_ambur/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b7c7b5] hover:text-white transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>@beblush_ambur</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        </EditorialReveal>

        {/* Bottom Legal Row */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#b7c7b5]">
          <p className="text-center md:text-left">{copy.footer.copyright}</p>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-1.5 text-[#d6ad45]/90 hover:text-[#d6ad45] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'அறிமுக ஒளி' : 'Replay Intro'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPolicyModal('privacy')}
              className="hover:text-[#d6ad45] transition-colors cursor-pointer"
            >
              {copy.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('terms')}
              className="hover:text-[#d6ad45] transition-colors cursor-pointer"
            >
              {copy.footer.terms}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {policyModal && (
          <motion.div
            key={policyModal}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#001d19]/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPolicyModal(null)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              className="bg-surface-container-lowest text-on-surface rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#d6ad45]/30"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif-display text-xl font-semibold text-on-surface">
                  {policyModal === 'privacy' ? copy.footer.privacy : copy.footer.terms}
                </h3>
                <button
                  type="button"
                  onClick={() => setPolicyModal(null)}
                  aria-label="Close policy dialog"
                  className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                {policyModal === 'privacy'
                  ? 'BE BLUSH Beauty Salon & Academy collects your contact details solely to coordinate salon appointments, bridal consultations, and beauty academy admissions at our Krishnapuram, Ambur studio. We do not sell or share client information with third parties.'
                  : 'Live slot bookings hold your selected hour pending confirmation from our studio team. Bridal date reservations, custom packages, and academy schedules are confirmed directly with BE BLUSH Beauty Salon & Academy.'}
              </p>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="w-full min-h-[44px] py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
};
