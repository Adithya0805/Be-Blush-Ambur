import React from 'react';
import { Sparkles, CalendarClock, Camera, ShieldCheck } from 'lucide-react';
import { AppRoute, OfferingTab } from '../data/blushData';

interface MobileBottomNavProps {
  currentRoute: AppRoute;
  activeHomeSection: 'salon' | 'academy' | 'contact';
  onNavigate: (route: AppRoute, options?: { tab?: OfferingTab; sectionId?: string }) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentRoute,
  onNavigate,
}) => {
  const handleNav = (
    e: React.MouseEvent,
    route: AppRoute,
    options?: { tab?: OfferingTab; sectionId?: string }
  ) => {
    e.preventDefault();
    onNavigate(route, options);
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-surface/95 backdrop-blur-xl border-t border-outline-variant/30 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
      aria-label="Mobile quick navigation"
    >
      <div className="flex justify-around items-center h-full px-4">
        <a
          href="#salon-services"
          data-path="salon-services"
          onClick={(e) =>
            handleNav(e, 'home', { tab: 'salon', sectionId: 'offerings' })
          }
          aria-current={currentRoute === 'home' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] transition-colors ${
            currentRoute === 'home'
              ? 'text-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[11px] leading-none">Salon</span>
        </a>

        <a
          href="#slots"
          data-path="live-slots"
          onClick={(e) => handleNav(e, 'slots')}
          aria-current={currentRoute === 'slots' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] transition-colors ${
            currentRoute === 'slots'
              ? 'text-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <CalendarClock className="w-5 h-5" />
          <span className="text-[11px] leading-none">Live Slots</span>
        </a>

        <a
          href="#gallery"
          data-path="bridal-gallery"
          onClick={(e) => handleNav(e, 'gallery')}
          aria-current={currentRoute === 'gallery' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] transition-colors ${
            currentRoute === 'gallery'
              ? 'text-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Camera className="w-5 h-5" />
          <span className="text-[11px] leading-none">Gallery</span>
        </a>

        <a
          href="#admin"
          data-path="admin"
          onClick={(e) => handleNav(e, 'admin')}
          aria-current={currentRoute === 'admin' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[44px] transition-colors ${
            currentRoute === 'admin'
              ? 'text-primary font-semibold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[11px] leading-none">Admin</span>
        </a>
      </div>
    </nav>
  );
};
