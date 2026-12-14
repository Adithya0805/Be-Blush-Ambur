import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AppRoute, GalleryLook } from './data/blushData';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AboutPage } from './components/pages/AboutPage';
import { ServicesPage } from './components/pages/ServicesPage';
import { BridalPage } from './components/pages/BridalPage';
import { AcademyPage } from './components/pages/AcademyPage';
import { ContactPage } from './components/pages/ContactPage';
import { GalleryHub } from './components/GalleryHub';
import { LiveSlotsPage } from './components/LiveSlotsPage';
import { AdminDashboard } from './components/AdminDashboard';
import { LookDetailModal } from './components/LookDetailModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageTransition } from './components/EditorialMotion';
import { OpeningGlowIntro } from './components/OpeningGlowIntro';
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
const INTRO_SEEN_KEY = 'beblush_opening_glow_seen';

function routeFromHash(hash: string): AppRoute {
  switch (hash) {
    case '#about':
      return 'about';
    case '#services':
    case '#salon':
      return 'services';
    case '#bridal':
      return 'bridal';
    case '#gallery':
      return 'gallery';
    case '#academy':
      return 'academy';
    case '#contact':
    case '#inquiry':
      return 'contact';
    case '#slots':
    case '#book':
      return 'slots';
    case '#admin':
      return 'admin';
    case '#onboarding':
      return 'onboarding';
    case '#review':
      return 'review';
    default:
      return 'home';
  }
}

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined') {
      return routeFromHash(window.location.hash);
    }
    return 'home';
  });

  // Bilingual language state shared across Public Website, Sub-Pages, Booking & Portals
  const [portalLang, setPortalLang] = useState<PortalLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  // Phase 1 Requirements Collection state (preserved intact)
  const [submissions, setSubmissions] = useState<RequirementsSubmission[]>(() =>
    loadAllSubmissions()
  );

  // Gallery saved looks & booking preselection state
  const [savedLookIds, setSavedLookIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? (JSON.parse(stored) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedLook, setSelectedLook] = useState<GalleryLook | null>(null);
  const [bookingServiceId, setBookingServiceId] = useState<string>('');
  const [bookingNotes, setBookingNotes] = useState<string>('');
  const [bookingBagSelection, setBookingBagSelection] = useState<SelectedMenuPayload | null>(null);

  // Luxury Opening Glow Reveal (runs automatically once per session on public routes)
  const [showOpeningGlow, setShowOpeningGlow] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const initialRoute = routeFromHash(window.location.hash);
    if (initialRoute === 'admin' || initialRoute === 'onboarding' || initialRoute === 'review') {
      return false;
    }
    try {
      return !sessionStorage.getItem(INTRO_SEEN_KEY);
    } catch {
      return true;
    }
  });

  const handleFinishOpeningGlow = useCallback(() => {
    setShowOpeningGlow(false);
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleReplayOpeningGlow = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShowOpeningGlow(true);
  }, []);

  const primaryPilotSubmission =
    submissions.find((s) => !s.isDemoSample) || submissions[0];

  // Sync <html lang="en|ta"> so Noto Sans Tamil activates cleanly
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = portalLang;
    }
  }, [portalLang]);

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
    const syncRouteFromLocation = () => {
      const nextRoute = routeFromHash(window.location.hash);
      setCurrentRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', syncRouteFromLocation);
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromLocation);
      window.removeEventListener('popstate', syncRouteFromLocation);
    };
  }, []);

  const handleNavigate = useCallback((route: AppRoute) => {
    setCurrentRoute(route);
    const nextHash = `#${route}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleSave = (id: string) => {
    setSavedLookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleOpenLiveBooking = (preselectedService?: string) => {
    setBookingServiceId(preselectedService ?? '');
    setBookingNotes('');
    setBookingBagSelection(null);
    handleNavigate('slots');
  };

  const handleBookSelectedServices = (payload: SelectedMenuPayload) => {
    setBookingServiceId(payload.primaryServiceId);
    setBookingNotes(payload.notesSummary);
    setBookingBagSelection(payload);
    handleNavigate('slots');
  };

  const handleBookLook = (look: GalleryLook) => {
    setSelectedLook(null);
    handleOpenLiveBooking(look.inquiryValue);
  };

  // Phase 1 Client Requirements Portal (#onboarding)
  if (currentRoute === 'onboarding' && primaryPilotSubmission) {
    return (
      <MotionConfig reducedMotion="user">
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
      </MotionConfig>
    );
  }

  // Phase 1 Internal Administrator Requirements Review Desk (#review)
  if (currentRoute === 'review') {
    return (
      <MotionConfig reducedMotion="user">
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
      </MotionConfig>
    );
  }

  // Multi-Page BE BLUSH Luxury Website, Sub-Pages, 5-Step Live Booking & Owner Admin Desk
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <OpeningGlowIntro
          visible={showOpeningGlow}
          lang={portalLang}
          onFinish={handleFinishOpeningGlow}
        />

        <div className="min-h-screen flex flex-col bg-surface text-on-surface">
          <Header
            currentRoute={currentRoute}
            lang={portalLang}
            onChangeLang={handleChangeLang}
            onNavigate={handleNavigate}
            onOpenBooking={handleOpenLiveBooking}
          />

          <main className={`flex-1 w-full ${currentRoute === 'admin' ? 'pt-16 md:pt-20' : ''}`}>
            <AnimatePresence mode="wait">
              <PageTransition routeKey={currentRoute}>
                {currentRoute === 'home' && (
                  <HomePage
                    lang={portalLang}
                    onNavigate={handleNavigate}
                    onOpenBooking={handleOpenLiveBooking}
                  />
                )}
                {currentRoute === 'about' && (
                  <AboutPage
                    lang={portalLang}
                    onBackHome={() => handleNavigate('home')}
                    onOpenBooking={handleOpenLiveBooking}
                    onOpenContact={() => handleNavigate('contact')}
                  />
                )}
                {currentRoute === 'services' && (
                  <ServicesPage
                    lang={portalLang}
                    onBackHome={() => handleNavigate('home')}
                    onOpenBooking={handleOpenLiveBooking}
                    onBookSelectedServices={handleBookSelectedServices}
                  />
                )}
                {currentRoute === 'bridal' && (
                  <BridalPage
                    lang={portalLang}
                    onBackHome={() => handleNavigate('home')}
                    onOpenBooking={handleOpenLiveBooking}
                    onOpenServices={() => handleNavigate('services')}
                  />
                )}
                {currentRoute === 'academy' && (
                  <AcademyPage
                    lang={portalLang}
                    onBackHome={() => handleNavigate('home')}
                    onOpenBooking={handleOpenLiveBooking}
                  />
                )}
                {currentRoute === 'contact' && (
                  <ContactPage
                    lang={portalLang}
                    onBackHome={() => handleNavigate('home')}
                    onOpenBooking={handleOpenLiveBooking}
                  />
                )}
                {currentRoute === 'gallery' && (
                  <GalleryHub
                    lang={portalLang}
                    savedLookIds={savedLookIds}
                    onToggleSave={handleToggleSave}
                    onSelectLook={setSelectedLook}
                    onOpenBooking={handleOpenLiveBooking}
                    onBackHome={() => handleNavigate('home')}
                  />
                )}
                {currentRoute === 'slots' && (
                  <LiveSlotsPage
                    lang={portalLang}
                    preselectedServiceId={bookingServiceId}
                    preselectedNotes={bookingNotes}
                    preselectedBag={bookingBagSelection}
                    onClearBagSelection={() => setBookingBagSelection(null)}
                    onBackHome={() => handleNavigate('home')}
                    onOpenAdmin={() => handleNavigate('admin')}
                    onOpenServices={() => handleNavigate('services')}
                  />
                )}
                {currentRoute === 'admin' && <AdminDashboard />}
              </PageTransition>
            </AnimatePresence>
          </main>

          <Footer
            lang={portalLang}
            onNavigate={handleNavigate}
            onOpenBooking={() => handleOpenLiveBooking()}
            onReplayIntro={handleReplayOpeningGlow}
          />

          <MobileBottomNav
            lang={portalLang}
            currentRoute={currentRoute}
            onNavigate={handleNavigate}
            onOpenBooking={() => handleOpenLiveBooking()}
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
    </MotionConfig>
  );
}

export default App;
