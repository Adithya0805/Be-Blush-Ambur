import { useCallback, useEffect, useState } from 'react';
import { AppRoute, GalleryLook, OfferingTab } from './data/blushData';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { GalleryHub } from './components/GalleryHub';
import { LiveSlotsPage } from './components/LiveSlotsPage';
import { AdminDashboard } from './components/AdminDashboard';
import { LookDetailModal } from './components/LookDetailModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const STORAGE_KEY = 'beblush_saved_looks';

function routeFromHash(hash: string): AppRoute {
  if (hash === '#gallery') return 'gallery';
  if (hash === '#slots' || hash === '#book') return 'slots';
  if (hash === '#admin') return 'admin';
  return 'home';
}

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      return routeFromHash(window.location.hash);
    }
    return 'home';
  });
  const [activeTab, setActiveTab] = useState<OfferingTab>('salon');
  const [activeHomeSection, setActiveHomeSection] = useState<'salon' | 'academy' | 'contact'>(
    'salon'
  );
  const [savedLookIds, setSavedLookIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? (JSON.parse(stored) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedLook, setSelectedLook] = useState<GalleryLook | null>(null);
  const [bookingServiceId, setBookingServiceId] = useState<string>('hd-bridal');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLookIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLookIds]);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentRoute(routeFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute, options?: { tab?: OfferingTab; sectionId?: string }) => {
      setCurrentRoute(route);

      if (route === 'gallery' || route === 'slots' || route === 'admin') {
        window.history.replaceState(null, '', `#${route}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (options?.tab) {
        setActiveTab(options.tab);
        setActiveHomeSection(options.tab);
      }

      if (options?.sectionId === 'inquiry') {
        setActiveHomeSection('contact');
      }

      const targetHash = options?.sectionId ? `#${options.sectionId}` : '#home';
      window.history.replaceState(null, '', targetHash);

      setTimeout(() => {
        if (options?.sectionId) {
          const el = document.getElementById(options.sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 40);
    },
    []
  );

  const handleTabChange = (tab: OfferingTab) => {
    setActiveTab(tab);
    setActiveHomeSection(tab);
  };

  const handleToggleSave = (id: string) => {
    setSavedLookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenLiveBooking = (preselectedService?: string) => {
    if (preselectedService) {
      setBookingServiceId(preselectedService);
    }
    handleNavigate('slots');
  };

  const handleBookLook = (look: GalleryLook) => {
    setSelectedLook(null);
    handleOpenLiveBooking(look.inquiryValue);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-surface text-on-surface">
        <Header
          currentRoute={currentRoute}
          activeHomeSection={activeHomeSection}
          onNavigate={handleNavigate}
          onOpenBooking={handleOpenLiveBooking}
        />

        <main className="flex-1 w-full pt-16 md:pt-20">
          {currentRoute === 'home' && (
            <HomePage
              activeTab={activeTab}
              onTabChange={handleTabChange}
              onOpenGallery={() => handleNavigate('gallery')}
              onOpenBooking={handleOpenLiveBooking}
            />
          )}
          {currentRoute === 'gallery' && (
            <GalleryHub
              savedLookIds={savedLookIds}
              onToggleSave={handleToggleSave}
              onSelectLook={setSelectedLook}
              onOpenBooking={handleOpenLiveBooking}
            />
          )}
          {currentRoute === 'slots' && (
            <LiveSlotsPage
              preselectedServiceId={bookingServiceId}
              onOpenAdmin={() => handleNavigate('admin')}
            />
          )}
          {currentRoute === 'admin' && <AdminDashboard />}
        </main>

        <Footer onNavigate={handleNavigate} onOpenBooking={() => handleOpenLiveBooking()} />

        <MobileBottomNav
          currentRoute={currentRoute}
          activeHomeSection={activeHomeSection}
          onNavigate={handleNavigate}
        />

        <LookDetailModal
          look={selectedLook}
          isSaved={selectedLook ? savedLookIds.includes(selectedLook.id) : false}
          onToggleSave={handleToggleSave}
          onClose={() => setSelectedLook(null)}
          onBookLook={handleBookLook}
        />
      </div>
    </ErrorBoundary>
  );
}

export default App;
