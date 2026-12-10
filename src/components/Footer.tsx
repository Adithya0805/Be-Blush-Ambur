import React, { useState } from 'react';
import { MapPin, Phone, MessageCircle, Camera, X } from 'lucide-react';
import { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  lang: PortalLanguage;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, onNavigate, onOpenBooking }) => {
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);
  const copy = SITE_COPY[lang];

  const handleLink = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="w-full bg-[#003b35] text-[#f8f5ec] pt-16 pb-24 md:pb-12 border-t border-[#d6ad45]/25">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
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

          {/* Contact Details */}
          <div className="lg:col-span-3 flex flex-col">
            <h4 className="font-serif-display text-base font-semibold text-[#d6ad45] mb-4">
              {copy.footer.contactTitle}
            </h4>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#d6ad45] shrink-0 mt-1" />
                <span className="text-[#f8f5ec]/85">
                  S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                </span>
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
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b7c7b5] hover:text-white transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#b7c7b5]">
          <p className="text-center md:text-left">{copy.footer.copyright}</p>
          <div className="flex items-center gap-6">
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

      {policyModal && (
        <div
          className="fixed inset-0 z-50 bg-[#002b26]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPolicyModal(null)}
        >
          <div
            className="bg-surface-container-lowest text-on-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-outline-variant/50"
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
          </div>
        </div>
      )}
    </footer>
  );
};
