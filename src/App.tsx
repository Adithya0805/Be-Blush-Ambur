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
import type { SelectedMenuPayload } from './components/SalonRateCard';
import { ClientRequirementsPortal } from './onboarding/ClientRequirementsPortal';
import { AdminReviewPortal } from './onboarding/AdminReviewPortal';
import {
  loadAllSubmissions,
  upsertSubmission,
} from './onboarding/storageAndReport';
import type { PortalLanguage, RequirementsSubmission } from './onboarding/types';

const STORAGE_KEY = 'beblush_saved_looks';
const LANG_STORAGE_KEY = 'beblush_phase1_lang';

function routeFromHash(hash: string): AppRoute {
  if (hash === '#review') return 'review';
  if (hash === '#home' || hash === '#salon' || hash === '#academy' || hash === '#inquiry') {
    return 'home';
  }
  if (hash === '#gallery') return 'gallery';
  if (hash === '#slots' || hash === '#book') return 'slots';
  if (hash === '#admin') return 'admin';
  return 'onboarding';
}

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      return routeFromHash(window.location.hash);
    }
    return 'onboarding';
  });

  // Phase 1 Requirements Collection state (shared between Client Portal & Internal Review Desk)
  const [portalLang, setPortalLang] = useState<PortalLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });
  const [submissions, setSubmissions] = useState<RequirementsSubmission[]>(() =>
    loadAllSubmissions()
  );

  // Preserved Salon Prototype state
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
  const [bookingNotes, setBookingNotes] = useState<string>('');

  const primaryPilotSubmission =
    submissions.find((s) => !s.isDemoSample) || submissions[0];

  const handleChangeLang = useCallback((nextLang: PortalLanguage) => {
    setPortalLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleUpdatePrimarySubmission = useCallback((next: RequirementsSubmission) => {
    setSubmissions((prev) =>
      prev.map((item) => (item.id === next.id ? next : item))
    );
  }, []);

  const handlePersistSubmission = useCallback(
    (target?: RequirementsSubmission) => {
      const toSave = target || primaryPilotSubmission;
      if (!toSave) return;
      const updatedList = upsertSubmission(toSave);
      setSubmissions(updatedList);
    },
    [primaryPilotSubmission]
  );

  const handleAddDemoSample = useCallback((sample: RequirementsSubmission) => {
    const updatedList = upsertSubmission(sample);
    setSubmissions(updatedList);
  }, []);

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

      if (
        route === 'onboarding' ||
        route === 'review' ||
        route === 'gallery' ||
        route === 'slots' ||
        route === 'admin'
      ) {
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
    setBookingNotes('');
    handleNavigate('slots');
  };

  const handleBookSelectedServices = (payload: SelectedMenuPayload) => {
    setBookingServiceId(payload.primaryServiceId);
    setBookingNotes(payload.notesSummary);
    handleNavigate('slots');
  };

  const handleBookLook = (look: GalleryLook) => {
    setSelectedLook(null);
    handleOpenLiveBooking(look.inquiryValue);
  };

  // Phase 1 Client Requirements Portal (Default Route)
  if (currentRoute === 'onboarding' && primaryPilotSubmission) {
    return (
      <ErrorBoundary>
        <ClientRequirementsPortal
          lang={portalLang}
          onChangeLang={handleChangeLang}
          submission={primaryPilotSubmission}
          onUpdateSubmission={handleUpdatePrimarySubmission}
          onSaveDraft={handlePersistSubmission}
          onOpenInternalReview={() => handleNavigate('review')}
          onOpenPrototype={() => handleNavigate('home')}
        />
      </ErrorBoundary>
    );
  }

  // Phase 1 Internal Administrator Requirements Review Desk
  if (currentRoute === 'review') {
    return (
      <ErrorBoundary>
        <AdminReviewPortal
          lang={portalLang}
          onChangeLang={handleChangeLang}
          submissions={submissions}
          onSaveSubmission={(next) => handlePersistSubmission(next)}
          onAddDemoSample={handleAddDemoSample}
          onOpenClientPortal={() => handleNavigate('onboarding')}
          onOpenPrototype={() => handleNavigate('home')}
        />
      </ErrorBoundary>
    );
  }

  // Preserved BE BLUSH Salon Prototype Routes (#home, #gallery, #slots, #admin)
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
              onBookSelectedServices={handleBookSelectedServices}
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
              preselectedNotes={bookingNotes}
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

        {/* Subtle return control back to Phase 1 Requirements Portal */}
        <button
          type="button"
          onClick={() => handleNavigate('onboarding')}
          className="fixed bottom-20 md:bottom-5 left-4 z-40 min-h-[40px] px-4 py-2 rounded-full bg-on-surface text-surface text-xs font-semibold shadow-lg hover:bg-primary transition-colors cursor-pointer"
        >
          ← Phase 1 Requirements Portal
        </button>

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
