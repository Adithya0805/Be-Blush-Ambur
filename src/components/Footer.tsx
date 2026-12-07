import React, { useState } from 'react';
import { MapPin, Phone, MessageCircle, Camera, X } from 'lucide-react';
import { AppRoute, OfferingTab } from '../data/blushData';

interface FooterProps {
  onNavigate: (route: AppRoute, options?: { tab?: OfferingTab; sectionId?: string }) => void;
  onOpenBooking: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenBooking }) => {
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);

  const handleLink = (
    e: React.MouseEvent,
    route: AppRoute,
    options?: { tab?: OfferingTab; sectionId?: string }
  ) => {
    e.preventDefault();
    onNavigate(route, options);
  };

  return (
    <footer className="w-full bg-surface-container-low pt-14 pb-24 md:pb-10 border-t border-outline-variant/25">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 mb-12">
          <div className="lg:col-span-5 flex flex-col pr-0 lg:pr-8">
            <span className="font-serif-display text-2xl font-semibold text-primary mb-3">
              BE BLUSH
            </span>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-4 max-w-md">
              Ambur&apos;s premier sanctuary for bespoke bridal artistry, clinical aesthetic skin
              care, and government-recognized cosmetology education.
            </p>
            <div className="text-xs font-semibold text-secondary tracking-wide">
              Beauty Salon &amp; Academy · Krishnapuram, Ambur, Tamil Nadu
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col">
            <h4 className="font-serif-display text-lg font-semibold text-on-surface mb-4">
              Salon &amp; Academy
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <a
                  href="#salon-services"
                  data-path="salon-services"
                  onClick={(e) =>
                    handleLink(e, 'home', { tab: 'salon', sectionId: 'offerings' })
                  }
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="#academy-courses"
                  data-path="academy-courses"
                  onClick={(e) =>
                    handleLink(e, 'home', { tab: 'academy', sectionId: 'offerings' })
                  }
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Courses
                </a>
              </li>
              <li>
                <a
                  href="#gallery"
                  data-path="gallery"
                  onClick={(e) => handleLink(e, 'gallery')}
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Gallery
                </a>
              </li>
              <li>
                <a
                  href="#slots"
                  data-path="live-slots"
                  onClick={(e) => handleLink(e, 'slots')}
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Live Slot Booking
                </a>
              </li>
              <li>
                <a
                  href="#admin"
                  data-path="admin"
                  onClick={(e) => handleLink(e, 'admin')}
                  className="text-on-surface-variant hover:text-primary transition-colors"
                >
                  Owner Admin Desk
                </a>
              </li>
              <li>
                <button
                  type="button"
                  data-path="book-appointment"
                  onClick={onOpenBooking}
                  className="text-on-surface-variant hover:text-primary transition-colors text-left cursor-pointer"
                >
                  Bridal Consultations
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 flex flex-col">
            <h4 className="font-serif-display text-lg font-semibold text-on-surface mb-4">
              Contact Us
            </h4>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-1" />
                <span className="text-on-surface-variant">
                  S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-primary shrink-0 mt-1" />
                <div className="flex flex-col gap-0.5 tabular-nums">
                  <a
                    href="tel:+918825438080"
                    className="text-on-surface-variant hover:text-primary transition-colors"
                  >
                    +91 88254 38080
                  </a>
                  <a
                    href="tel:+919344348207"
                    className="text-on-surface-variant hover:text-primary transition-colors"
                  >
                    +91 93443 48207
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-5 pt-1">
                <a
                  href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20your%20services."
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-on-secondary-container transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-on-surface transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-surface-container-high px-5 py-3.5 rounded-xl text-xs text-on-surface-variant">
          <p className="text-center md:text-left">
            © 2026 BE BLUSH Beauty Salon &amp; Academy. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setPolicyModal('privacy')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('terms')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
          </div>
        </div>
      </div>

      {policyModal && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPolicyModal(null)}
        >
          <div
            className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl border border-outline-variant/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif-display text-xl font-semibold text-on-surface">
                {policyModal === 'privacy' ? 'Client Privacy Policy' : 'Studio & Academy Terms'}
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
            <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
              {policyModal === 'privacy'
                ? 'BE BLUSH Beauty Salon & Academy collects your contact details solely to coordinate bridal trials, salon appointments, and cosmetology course admissions at our Krishnapuram, Ambur studio. We never share client information with third parties.'
                : 'Bridal date reservations require an advance confirmation deposit at our S.K. Road studio. Academy enrollment includes practical kit allocation and flexible 0% EMI schedules discussed during admissions counseling.'}
            </p>
            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              className="w-full py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
