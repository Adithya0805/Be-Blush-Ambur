import { useCallback, useEffect, useState } from 'react';
import { AppRoute, GalleryLook, OfferingTab } from './data/blushData';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { GalleryHub } from './components/GalleryHub';
import { LookDetailModal } from './components/LookDetailModal';
import { BookingModal } from './components/BookingModal';

const STORAGE_KEY = 'beblush_saved_looks';

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#gallery') {
      return 'gallery';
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
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingService, setBookingService] = useState<string>('hd-bridal');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedLookIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLookIds]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#gallery') {
        setCurrentRoute('gallery');
      } else {
        setCurrentRoute('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute, options?: { tab?: OfferingTab; sectionId?: string }) => {
      setCurrentRoute(route);

      if (route === 'gallery') {
        window.history.replaceState(null, '', '#gallery');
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

  const handleOpenBooking = (preselectedService?: string) => {
    if (preselectedService) {
      setBookingService(preselectedService);
    }
    setBookingOpen(true);
  };

  const handleBookLook = (look: GalleryLook) => {
    setSelectedLook(null);
    setBookingService(look.inquiryValue);
    setBookingOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header
        currentRoute={currentRoute}
        activeHomeSection={activeHomeSection}
        onNavigate={handleNavigate}
        onOpenBooking={handleOpenBooking}
      />

      <main className="flex-1 w-full pt-16 md:pt-20">
        {currentRoute === 'home' ? (
          <HomePage
            activeTab={activeTab}
            onTabChange={handleTabChange}
            onOpenGallery={() => handleNavigate('gallery')}
            onOpenBooking={handleOpenBooking}
          />
        ) : (
          <GalleryHub
            savedLookIds={savedLookIds}
            onToggleSave={handleToggleSave}
            onSelectLook={setSelectedLook}
            onOpenBooking={handleOpenBooking}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onOpenBooking={() => handleOpenBooking()} />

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

      <BookingModal
        isOpen={bookingOpen}
        preselectedService={bookingService}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}

export default App;
