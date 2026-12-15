import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Menu, Phone, X } from 'lucide-react';
import type { AppRoute } from '../data/blushData';
import type { PortalLanguage } from '../onboarding/types';
import { BeBlushOfficialLogo } from './BeBlushOfficialLogo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { LUXURY_EASE, LUXURY_SPRING, ScrollProgressBar } from './EditorialMotion';
import { useScrollChromeVisibility } from '../hooks/useScrollChromeVisibility';

interface HeaderProps {
  currentRoute: AppRoute;
  lang: PortalLanguage;
  onChangeLang: (lang: PortalLanguage) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
  transparentOverHero?: boolean;
}

/**
 * Unified Deep Forest Emerald (#062619) Sticky Navigation Bar + Full-Screen Mobile Slide Drawer
 * Used across the Homepage (transparent-to-emerald over hero) and all public subpages.
 * Strictly customer-only links (zero internal staff/admin routes).
 */
export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  lang,
  onChangeLang,
  onNavigate,
  onOpenBooking,
  transparentOverHero = false,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isScrolled } = useScrollChromeVisibility();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleLinkClick = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (route === currentRoute) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    onNavigate(route);
  };

  const desktopLinks: Array<{
    key: AppRoute;
    label: string;
    mobileLabel: string;
    href: string;
    active: boolean;
  }> = [
    {
      key: 'home',
      label: lang === 'ta' ? 'முகப்பு' : 'HOME',
      mobileLabel: lang === 'ta' ? 'முகப்பு (Home)' : 'Home',
      href: '#home',
      active: currentRoute === 'home',
    },
    {
      key: 'services',
      label: lang === 'ta' ? 'சேவைகள்' : 'SERVICES',
      mobileLabel: lang === 'ta' ? '115+ சேவைகள் பட்டியல்' : '115+ Services Menu',
      href: '#services',
      active: currentRoute === 'services',
    },
    {
      key: 'bridal',
      label: lang === 'ta' ? 'மணப்பெண்' : 'BRIDAL',
      mobileLabel: lang === 'ta' ? 'மணப்பெண் & முகூர்த்தம்' : 'Bridal Atelier',
      href: '#bridal',
      active: currentRoute === 'bridal',
    },
    {
      key: 'academy',
      label: lang === 'ta' ? 'அகாடமி' : 'ACADEMY',
      mobileLabel: lang === 'ta' ? 'அழகுக்கலை அகாடமி' : 'Beauty Academy',
      href: '#academy',
      active: currentRoute === 'academy',
    },
    {
      key: 'gallery',
      label: lang === 'ta' ? 'படத்தொகுப்பு' : 'GALLERY',
      mobileLabel: lang === 'ta' ? 'படத்தொகுப்பு' : 'Lookbook Gallery',
      href: '#gallery',
      active: currentRoute === 'gallery',
    },
    {
      key: 'contact',
      label: lang === 'ta' ? 'தொடர்பு' : 'CONTACT',
      mobileLabel: lang === 'ta' ? 'தொடர்பு & முகவரி' : 'Contact & Location',
      href: '#contact',
      active: currentRoute === 'contact',
    },
  ];

  const headerSurfaceClass =
    transparentOverHero && !isScrolled && !mobileMenuOpen
      ? 'bg-gradient-to-b from-[#062619]/88 via-[#062619]/52 to-transparent border-transparent'
      : isScrolled || mobileMenuOpen
        ? 'bg-[#062619]/98 backdrop-blur-md border-[#D4AF37]/30 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]'
        : 'bg-[#062619]/98 backdrop-blur-md border-[#D4AF37]/20';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-250 ${headerSurfaceClass}`}
      >
      <div className="max-w-[1320px] mx-auto h-[68px] sm:h-[74px] md:h-[82px] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Left: Official BE BLUSH Gold Brush + BB Monogram Logo (Compact on Mobile) */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          aria-label="BE BLUSH Professional Beauty Salon & Academy Home"
          className="shrink-0 focus-visible:outline-none"
        >
          <BeBlushOfficialLogo variant="header" />
        </a>

        {/* Center (Desktop): Active Route Highlighted in Metallic Gold */}
        <nav
          className="hidden lg:flex items-center gap-5 xl:gap-7"
          aria-label="Primary navigation"
        >
          {desktopLinks.map((item) => (
            <a
              key={item.key}
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              onClick={(e) => handleLinkClick(e, item.key)}
              className={`group relative text-[11px] uppercase tracking-[0.18em] whitespace-nowrap shrink-0 py-2 transition-colors ${
                item.active
                  ? 'text-[#E5C158] font-semibold'
                  : 'text-[#FDFBF7]/90 hover:text-[#E5C158] font-medium'
              }`}
            >
              <span>{item.label}</span>
              {item.active ? (
                <motion.span
                  layoutId="site-active-nav"
                  transition={LUXURY_SPRING}
                  className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#D4AF37]"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[1px] bg-[#D4AF37]/80 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200 ease-out"
                />
              )}
            </a>
          ))}
        </nav>

        {/* Right: EN | தமிழ் Toggle + Metallic Gold BOOK Button (Always Visible) + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
            className="inline-flex metallic-gold-btn luxury-gold-cta min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 xl:px-5 rounded-sm text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] items-center justify-center whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">{lang === 'ta' ? 'புக்' : 'BOOK'}</span>
            <span className="hidden sm:inline">
              {lang === 'ta' ? 'நேரடி முன்பதிவு' : 'BOOK ONLINE'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-sm border border-[#D4AF37]/45 bg-[#0B3524]/85 text-[#FDFBF7] hover:border-[#E5C158] transition-colors cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>
        </div>
      </div>

        {isScrolled && <ScrollProgressBar />}
      </header>

      {/* Mobile Full-Screen Deep Forest Emerald Drawer — Portaled to document.body so header backdrop-blur never traps fixed inset-0 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, x: 32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 32 }}
                transition={{ duration: 0.24, ease: LUXURY_EASE }}
                className="lg:hidden fixed inset-0 z-[90] h-[100dvh] w-full bg-[#062619] text-[#FDFBF7] flex flex-col overflow-y-auto"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile navigation menu"
              >
                {/* Drawer Top Header */}
                <div className="h-[68px] sm:h-[74px] px-4 sm:px-6 flex items-center justify-between border-b border-[#D4AF37]/25 shrink-0">
                  <BeBlushOfficialLogo variant="header" />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9, rotate: 90 }}
                    transition={{ duration: 0.18 }}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-sm border border-[#D4AF37]/40 bg-[#0B3524] text-[#FDFBF7] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                {/* Staggered Large Thumb-Friendly Menu Links (min-h 54px) */}
                <nav className="flex-1 px-5 py-4 flex flex-col divide-y divide-[#D4AF37]/15">
                  {desktopLinks.map((item, idx) => (
                    <motion.a
                      key={item.key}
                      href={item.href}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: 0.04 + idx * 0.045,
                        ease: LUXURY_EASE,
                      }}
                      whileTap={{ scale: 0.985, x: 4 }}
                      onClick={(e) => handleLinkClick(e, item.key)}
                      className={`min-h-[54px] py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        item.active
                          ? 'text-[#E5C158] font-semibold'
                          : 'text-[#FDFBF7]/92 hover:text-[#E5C158] font-medium'
                      }`}
                    >
                      <span className="font-editorial text-[1.45rem] tracking-[0.02em]">
                        {item.mobileLabel}
                      </span>
                      <ChevronRight className="w-5 h-5 text-[#D4AF37] shrink-0" />
                    </motion.a>
                  ))}
                </nav>

                {/* Quick-Tap Phone Numbers + Primary Book Online CTA */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.22, ease: LUXURY_EASE }}
                  className="px-5 pt-4 pb-8 border-t border-[#D4AF37]/25 bg-[#041B12] space-y-4 shrink-0"
                >
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E5C158] mb-2.5">
                      {lang === 'ta' ? 'நேரடி அழைப்பு · ஆம்பூர் ஸ்டுடியோ' : 'QUICK-TAP CALL · AMBUR STUDIO'}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                      <motion.a
                        whileTap={{ scale: 0.97 }}
                        href="tel:+918825438080"
                        className="min-h-[44px] px-3 py-2 rounded-sm border border-[#D4AF37]/35 bg-[#062619] text-[#FDFBF7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
                        <span>+91 88254 38080</span>
                      </motion.a>
                      <motion.a
                        whileTap={{ scale: 0.97 }}
                        href="tel:+919344348207"
                        className="min-h-[44px] px-3 py-2 rounded-sm border border-[#D4AF37]/35 bg-[#062619] text-[#FDFBF7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
                        <span>+91 93443 48207</span>
                      </motion.a>
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenBooking();
                    }}
                    className="w-full min-h-[48px] rounded-sm metallic-gold-btn luxury-gold-cta text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center cursor-pointer"
                  >
                    <span>{lang === 'ta' ? 'நேரடி நேரம் முன்பதிவு' : 'BOOK ONLINE'}</span>
                  </motion.button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
