import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { AppRoute, OfferingTab } from '../data/blushData';

interface HeaderProps {
  currentRoute: AppRoute;
  activeHomeSection: 'salon' | 'academy' | 'contact';
  onNavigate: (route: AppRoute, options?: { tab?: OfferingTab; sectionId?: string }) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  activeHomeSection,
  onNavigate,
  onOpenBooking,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (
    e: React.MouseEvent,
    route: AppRoute,
    options?: { tab?: OfferingTab; sectionId?: string }
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(route, options);
  };

  const isSalonActive = currentRoute === 'home' && activeHomeSection === 'salon';
  const isAcademyActive = currentRoute === 'home' && activeHomeSection === 'academy';
  const isGalleryActive = currentRoute === 'gallery';
  const isSlotsActive = currentRoute === 'slots';
  const isAdminActive = currentRoute === 'admin';

  return (
    <header className="fixed top-0 w-full z-50 bg-surface/92 backdrop-blur-xl border-b border-outline-variant/25">
      <div className="max-w-[1440px] mx-auto h-16 md:h-20 px-5 lg:px-12 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-11 h-11 -ml-2 flex items-center justify-center text-on-surface hover:text-primary transition-colors rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <a
            href="#home"
            data-path="home"
            onClick={(e) => handleLinkClick(e, 'home', { tab: 'salon' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-primary rounded-md"
          >
            <BrandMark className="w-8 h-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
            <span className="font-serif-display text-lg md:text-xl font-semibold tracking-wide text-primary whitespace-nowrap shrink-0">
              BE BLUSH
            </span>
          </a>
        </div>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Primary navigation">
          <a
            href="#salon-services"
            data-path="salon-services"
            aria-current={isSalonActive ? 'page' : undefined}
            onClick={(e) =>
              handleLinkClick(e, 'home', { tab: 'salon', sectionId: 'offerings' })
            }
            className={`text-sm tracking-wide whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              isSalonActive
                ? 'text-primary font-semibold border-primary'
                : 'text-on-surface-variant hover:text-on-surface border-transparent font-medium'
            }`}
          >
            Salon Services
          </a>
          <a
            href="#academy-courses"
            data-path="academy-courses"
            aria-current={isAcademyActive ? 'page' : undefined}
            onClick={(e) =>
              handleLinkClick(e, 'home', { tab: 'academy', sectionId: 'offerings' })
            }
            className={`text-sm tracking-wide whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              isAcademyActive
                ? 'text-primary font-semibold border-primary'
                : 'text-on-surface-variant hover:text-on-surface border-transparent font-medium'
            }`}
          >
            Academy Courses
          </a>
          <a
            href="#gallery"
            data-path="gallery"
            aria-current={isGalleryActive ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, 'gallery')}
            className={`text-sm tracking-wide whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              isGalleryActive
                ? 'text-primary font-semibold border-primary'
                : 'text-on-surface-variant hover:text-on-surface border-transparent font-medium'
            }`}
          >
            Gallery
          </a>
          <a
            href="#slots"
            data-path="live-slots"
            aria-current={isSlotsActive ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, 'slots')}
            className={`text-sm tracking-wide whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              isSlotsActive
                ? 'text-primary font-semibold border-primary'
                : 'text-on-surface-variant hover:text-on-surface border-transparent font-medium'
            }`}
          >
            Live Slots
          </a>
          <a
            href="#admin"
            data-path="admin"
            aria-current={isAdminActive ? 'page' : undefined}
            onClick={(e) => handleLinkClick(e, 'admin')}
            className={`text-sm tracking-wide whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              isAdminActive
                ? 'text-primary font-semibold border-primary'
                : 'text-on-surface-variant hover:text-on-surface border-transparent font-medium'
            }`}
          >
            Admin
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            data-path="book-appointment"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenBooking();
            }}
            className="px-5 py-2.5 bg-primary text-on-primary text-sm font-semibold rounded-full shadow-[0_4px_14px_rgba(138,72,83,0.22)] hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Book Now
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface-container-lowest border-t border-outline-variant/30 px-5 py-4 shadow-lg">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation drawer">
            <a
              href="#salon-services"
              onClick={(e) =>
                handleLinkClick(e, 'home', { tab: 'salon', sectionId: 'offerings' })
              }
              className={`px-3 py-3 rounded-lg text-sm font-semibold flex items-center justify-between ${
                isSalonActive ? 'bg-primary-fixed/40 text-primary' : 'text-on-surface'
              }`}
            >
              <span>Salon Services</span>
              <span className="text-xs text-on-surface-variant">Bridal &amp; Skin</span>
            </a>
            <a
              href="#academy-courses"
              onClick={(e) =>
                handleLinkClick(e, 'home', { tab: 'academy', sectionId: 'offerings' })
              }
              className={`px-3 py-3 rounded-lg text-sm font-semibold flex items-center justify-between ${
                isAcademyActive ? 'bg-primary-fixed/40 text-primary' : 'text-on-surface'
              }`}
            >
              <span>Academy Courses</span>
              <span className="text-xs text-on-surface-variant">Certified Diplomas</span>
            </a>
            <a
              href="#slots"
              onClick={(e) => handleLinkClick(e, 'slots')}
              className={`px-3 py-3 rounded-lg text-sm font-semibold flex items-center justify-between ${
                isSlotsActive ? 'bg-primary-fixed/40 text-primary' : 'text-on-surface'
              }`}
            >
              <span>Live Slot Booking</span>
              <span className="text-xs text-secondary">9 AM – 9 PM Live</span>
            </a>
            <a
              href="#gallery"
              onClick={(e) => handleLinkClick(e, 'gallery')}
              className={`px-3 py-3 rounded-lg text-sm font-semibold flex items-center justify-between ${
                isGalleryActive ? 'bg-primary-fixed/40 text-primary' : 'text-on-surface'
              }`}
            >
              <span>The Artistry Gallery</span>
              <span className="text-xs text-on-surface-variant">Lookbook</span>
            </a>
            <a
              href="#admin"
              onClick={(e) => handleLinkClick(e, 'admin')}
              className={`px-3 py-3 rounded-lg text-sm font-semibold flex items-center justify-between ${
                isAdminActive ? 'bg-primary-fixed/40 text-primary' : 'text-on-surface'
              }`}
            >
              <span>Owner Admin Desk</span>
              <span className="text-xs text-on-surface-variant">Confirm &amp; WhatsApp</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
};
