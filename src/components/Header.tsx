import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, CalendarCheck, ShieldCheck, ClipboardList, FileCheck2 } from 'lucide-react';
import { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LUXURY_EASE } from './EditorialMotion';

interface HeaderProps {
  currentRoute: AppRoute;
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  lang,
  onChangeLang,
  onNavigate,
  onOpenBooking,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const copy = SITE_COPY[lang];

  const handleLinkClick = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const navLinks: Array<{
    key: AppRoute;
    label: string;
    href: string;
    active: boolean;
  }> = [
    { key: 'home', label: copy.nav.home, href: '#home', active: currentRoute === 'home' },
    { key: 'about', label: copy.nav.about, href: '#about', active: currentRoute === 'about' },
    {
      key: 'services',
      label: copy.nav.services,
      href: '#services',
      active: currentRoute === 'services',
    },
    { key: 'bridal', label: copy.nav.bridal, href: '#bridal', active: currentRoute === 'bridal' },
    {
      key: 'gallery',
      label: copy.nav.gallery,
      href: '#gallery',
      active: currentRoute === 'gallery',
    },
    {
      key: 'academy',
      label: copy.nav.academy,
      href: '#academy',
      active: currentRoute === 'academy',
    },
    {
      key: 'contact',
      label: copy.nav.contact,
      href: '#contact',
      active: currentRoute === 'contact',
    },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#003b35]/96 backdrop-blur-md border-b border-[#d6ad45]/22">
      <div className="max-w-[1440px] mx-auto h-16 md:h-20 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Official BE BLUSH Transparent Logo */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          aria-label="BE BLUSH Beauty Salon & Academy Home"
          className="flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#d6ad45] py-1"
        >
          <BrandLogo variant="header" className="hidden sm:block" />
          <BrandLogo variant="compact" className="sm:hidden" />
        </a>

        {/* Zone 2: Desktop Single-Line Navigation with Smooth Gold Active Glide */}
        <nav
          className="hidden lg:flex items-center gap-6 xl:gap-7"
          aria-label="Primary navigation"
        >
          {navLinks.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.key)}
              className={`relative text-sm tracking-wide whitespace-nowrap shrink-0 py-2 transition-colors ${
                item.active
                  ? 'text-[#d6ad45] font-semibold'
                  : 'text-[#f8f5ec]/90 hover:text-[#d6ad45] font-medium'
              }`}
            >
              <span>{item.label}</span>
              {item.active && (
                <motion.span
                  layoutId="be-blush-active-nav"
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-[#d6ad45]"
                />
              )}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Book Appointment CTA / Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LanguageSwitcher lang={lang} onChange={onChangeLang} tone="emerald" compact />

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.16, ease: LUXURY_EASE }}
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenBooking();
            }}
            className="hidden md:inline-flex items-center justify-center min-h-[42px] px-5 py-2 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ad45]"
          >
            {copy.nav.bookAppointment}
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded-xl text-[#f8f5ec] hover:text-[#d6ad45] hover:bg-white/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6ad45]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile & Tablet Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            className="lg:hidden bg-[#002b26] border-t border-[#d6ad45]/20 px-5 pt-4 pb-6 shadow-2xl max-h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation drawer">
              {navLinks.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.key)}
                  className={`min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between transition-colors ${
                    item.active
                      ? 'bg-[#003b35] text-[#d6ad45] font-semibold border border-[#d6ad45]/30'
                      : 'text-[#f8f5ec] hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                </a>
              ))}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenBooking();
                }}
                className="mt-3 w-full min-h-[48px] px-5 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>{copy.nav.bookAppointment}</span>
              </button>

              {/* Preserved Management & Phase 1 Portals */}
              <div className="mt-4 pt-4 border-t border-[#d6ad45]/18 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  href="#admin"
                  onClick={(e) => handleLinkClick(e, 'admin')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-[#b7c7b5] inline-flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-[#d6ad45] shrink-0" />
                  <span>{copy.nav.adminPortal}</span>
                </a>
                <a
                  href="#onboarding"
                  onClick={(e) => handleLinkClick(e, 'onboarding')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-[#b7c7b5] inline-flex items-center gap-2"
                >
                  <ClipboardList className="w-4 h-4 text-[#d6ad45] shrink-0" />
                  <span>{copy.nav.clientOnboarding}</span>
                </a>
                <a
                  href="#review"
                  onClick={(e) => handleLinkClick(e, 'review')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-[#b7c7b5] inline-flex items-center gap-2"
                >
                  <FileCheck2 className="w-4 h-4 text-[#d6ad45] shrink-0" />
                  <span>{copy.nav.teamReview}</span>
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
