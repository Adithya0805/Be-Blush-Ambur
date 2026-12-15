import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Menu,
  X,
  CalendarCheck,
  ShieldCheck,
  ClipboardList,
  FileCheck2,
  PhoneCall,
  MessageCircle,
} from 'lucide-react';
import { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { SITE_COPY } from '../data/siteI18n';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LUXURY_EASE, LUXURY_SPRING, ScrollProgressBar } from './EditorialMotion';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';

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
  const { chromeVisible, isScrolled } = useScrollChromeVisibility();
  const copy = SITE_COPY[lang];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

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

  const hasFullBleedHero = currentRoute !== 'admin' && currentRoute !== 'onboarding' && currentRoute !== 'review';
  const isHeroTransparent = hasFullBleedHero && !isScrolled && !mobileMenuOpen;
  const isHeaderHidden = !chromeVisible && !mobileMenuOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transform-gpu transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] border-b ${
        isHeaderHidden ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      } ${
        isHeroTransparent
          ? 'bg-gradient-to-b from-[#01180e]/52 via-[#01180e]/16 to-transparent border-white/8'
          : isScrolled
            ? 'bg-[#002823]/95 backdrop-blur-lg border-[#d6ad45]/25 shadow-[0_10px_30px_-14px_rgba(0,18,16,0.65)]'
            : 'bg-[#003b35]/96 backdrop-blur-md border-[#d6ad45]/20'
      }`}
    >
      <div className="max-w-[1440px] mx-auto h-[4.75rem] md:h-[5.75rem] px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Official BE BLUSH Transparent Logo */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          aria-label="BE BLUSH Beauty Salon & Academy Home"
          className="flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#d6ad45] py-1 transition-opacity hover:opacity-95"
        >
          <BrandLogo variant="header" className="hidden sm:block" />
          <BrandLogo variant="compact" className="sm:hidden" />
        </a>

        {/* Zone 2: Desktop Single-Line Navigation with Smooth Gold Active Glide */}
        <nav
          className="hidden lg:flex items-center gap-6 xl:gap-8"
          aria-label="Primary navigation"
        >
          {navLinks.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.key)}
              className={`group relative text-[13px] tracking-[0.12em] uppercase whitespace-nowrap shrink-0 py-2 transition-colors ${
                item.active
                  ? 'text-[#d6ad45] font-semibold'
                  : 'text-[#f8f5ec]/92 hover:text-[#d6ad45] font-medium'
              }`}
            >
              <span>{item.label}</span>
              {item.active ? (
                <motion.span
                  layoutId="be-blush-active-nav"
                  transition={LUXURY_SPRING}
                  className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#d6ad45]"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[1px] bg-[#d6ad45]/60 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200 ease-out"
                />
              )}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Switcher + Architectural Book Online CTA / Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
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
            className={`hidden md:inline-flex items-center justify-center min-h-[42px] px-5 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ad45] ${
              isHeroTransparent
                ? 'editorial-btn-outline-light'
                : 'luxury-gold-cta bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] shadow-sm'
            }`}
          >
            <span>{copy.nav.bookAppointment}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-11 h-11 flex items-center justify-center rounded-lg text-[#f8f5ec] hover:text-[#d6ad45] hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6ad45]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>
        </div>
      </div>

      {/* Ultra-thin Champagne Gold Reading Progress Bar */}
      {!isHeroTransparent && <ScrollProgressBar />}

      {/* Animated Mobile & Tablet Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-0 top-16 md:top-20 bg-[#001a17]/65 backdrop-blur-[2px] z-40"
            />
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="relative z-50 lg:hidden bg-[#002b26] border-t border-[#d6ad45]/20 px-5 pt-4 pb-6 shadow-2xl max-h-[calc(100vh-4rem)] overflow-y-auto"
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

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenBooking();
                  }}
                  className="luxury-gold-cta mt-3 w-full min-h-[48px] px-5 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>{copy.nav.bookAppointment}</span>
                </motion.button>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <a
                    href="tel:+918825438080"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#003b35] border border-[#d6ad45]/35 text-[#f8f5ec] text-xs font-semibold inline-flex items-center justify-center gap-1.5 tabular-nums whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#d6ad45] shrink-0" />
                    <span>+91 88254 38080</span>
                  </a>
                  <a
                    href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20an%20appointment."
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#003b35] border border-[#b7c7b5]/40 text-[#f8f5ec] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#d6ad45] shrink-0" />
                    <span>{copy.nav.whatsapp}</span>
                  </a>
                </div>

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
          </>
        )}
      </AnimatePresence>
    </header>
  );
};

