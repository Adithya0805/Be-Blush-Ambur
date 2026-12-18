import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { AppRoute, GalleryLook } from './data/blushData';
import {
  EnrichedMenuServiceItem,
  formatEstimatedDuration,
} from './data/serviceMenuData';
import {
  CatalogServiceRecord,
  formatServicePriceLocalized,
  getLocalizedServiceName,
  usePublishedServicesCatalog,
} from './lib/servicesCatalog';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { OpeningGlowIntro } from './components/OpeningGlowIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageTransition } from './components/EditorialMotion';
import type { SelectedMenuPayload } from './components/SalonRateCard';

const AboutPage = lazy(() =>
  import('./components/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const ServicesPage = lazy(() =>
  import('./components/pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const BridalPage = lazy(() =>
  import('./components/pages/BridalPage').then((m) => ({ default: m.BridalPage }))
);
const AcademyPage = lazy(() =>
  import('./components/pages/AcademyPage').then((m) => ({ default: m.AcademyPage }))
);
const ContactPage = lazy(() =>
  import('./components/pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const GalleryHub = lazy(() =>
  import('./components/GalleryHub').then((m) => ({ default: m.GalleryHub }))
);
const ExpressBookingPage = lazy(() =>
  import('./components/booking/ExpressBookingPage').then((m) => ({
    default: m.ExpressBookingPage,
  }))
);
const BookingBagSheet = lazy(() =>
  import('./components/menu/BookingBagSheet').then((m) => ({ default: m.BookingBagSheet }))
);
const LookDetailModal = lazy(() =>
  import('./components/LookDetailModal').then((m) => ({ default: m.LookDetailModal }))
);

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const ClientRequirementsPortal = lazy(() =>
  import('./onboarding/ClientRequirementsPortal').then((m) => ({
    default: m.ClientRequirementsPortal,
  }))
);
const AdminReviewPortal = lazy(() =>
  import('./onboarding/AdminReviewPortal').then((m) => ({ default: m.AdminReviewPortal }))
);
import {
  loadAllSubmissions,
  upsertSubmission,
} from './onboarding/storageAndReport';
import type { PortalLanguage, RequirementsSubmission } from './onboarding/types';

const STORAGE_KEY = 'beblush_saved_looks';
const LANG_STORAGE_KEY = 'beblush_phase1_lang';
const BAG_STORAGE_KEY = 'beblush_service_bag_ids';

const QUICK_ADDON_PRIORITY_IDS = [
  'th-eyebrow',
  'th-upperlips',
  'dt-feet',
  'hf-cutfile',
  'wx-hot-underarms',
  'ad-blastdry',
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function parseLocationRoute(): { route: AppRoute; serviceParam: string } {
  if (typeof window === 'undefined') {
    return { route: 'home', serviceParam: '' };
  }
  const rawHash = window.location.hash || '';
  const [hashBase, hashQuery] = rawHash.split('?');
  const hashParams = new URLSearchParams(hashQuery || '');
  const searchParams = new URLSearchParams(window.location.search || '');
  const serviceParam = hashParams.get('service') || searchParams.get('service') || '';
  const rawPath = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
  const routeKey = hashBase || (rawPath && rawPath !== '' ? `#${rawPath.slice(1)}` : '');

  switch (routeKey) {
    case '#about':
      return { route: 'about', serviceParam };
    case '#services':
    case '#salon':
      return { route: 'services', serviceParam };
    case '#bridal':
      return { route: 'bridal', serviceParam };
    case '#gallery':
      return { route: 'gallery', serviceParam };
    case '#academy':
      return { route: 'academy', serviceParam };
    case '#contact':
    case '#inquiry':
      return { route: 'contact', serviceParam };
    case '#slots':
    case '#book':
      return { route: 'slots', serviceParam };
    case '#admin':
      return { route: 'admin', serviceParam };
    case '#onboarding':
      return { route: 'onboarding', serviceParam };
    case '#review':
      return { route: 'review', serviceParam };
    default:
      return { route: 'home', serviceParam };
  }
}

export function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => parseLocationRoute().route);

  // Luxury Opening Curtain Reveal on initial public site visit (skip on direct booking/admin/portal routes)
  const [showOpeningIntro, setShowOpeningIntro] = useState<boolean>(() => {
    const initial = parseLocationRoute().route;
    return (
      initial !== 'admin' &&
      initial !== 'onboarding' &&
      initial !== 'review' &&
      initial !== 'slots'
    );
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

  // Global Shared Service Bag across Menu, Homepage, and Booking Page
  const [selectedBagIds, setSelectedBagIds] = useState<string[]>(() => {
    try {
      const raw = sessionStorage.getItem(BAG_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
    } catch {
      return [];
    }
  });
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [focusStep3Tick, setFocusStep3Tick] = useState<number>(0);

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
  const publishedServices = usePublishedServicesCatalog();
  const [selectedLook, setSelectedLook] = useState<GalleryLook | null>(null);
  const [bookingServiceId, setBookingServiceId] = useState<string>(
    () => parseLocationRoute().serviceParam
  );
  const [bookingNotes, setBookingNotes] = useState<string>('');
  const [bookingBagSelection, setBookingBagSelection] = useState<SelectedMenuPayload | null>(null);

  const primaryPilotSubmission =
    submissions.find((s) => !s.isDemoSample) || submissions[0];

  // Sync <html lang="en|ta"> so Noto Sans Tamil activates cleanly
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = portalLang;
    }
  }, [portalLang]);

  // Ensure canonical link, OpenGraph/Twitter image URLs, and Google JSON-LD logo resolve to full origin
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const origin = window.location.origin;
    const pageUrl = `${origin}${window.location.pathname}`;

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;

    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector(selector) as HTMLMetaElement | null;
      if (el) el.content = content;
    };

    let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = pageUrl;
    setMetaContent('meta[property="og:image"]', `${origin}/og-image.webp`);
    setMetaContent('meta[name="twitter:image"]', `${origin}/og-image.webp`);

    const ldScript = document.getElementById('beblush-ld-json');
    if (ldScript?.textContent) {
      try {
        const parsed = JSON.parse(ldScript.textContent) as Record<string, unknown>;
        parsed.url = origin;
        parsed.logo = `${origin}/android-chrome-512x512.png`;
        parsed.image = `${origin}/og-image.webp`;
        ldScript.textContent = JSON.stringify(parsed);
      } catch {
        // Ignore JSON-LD parse error
      }
    }
  }, [currentRoute]);

  // Persist global bag across page views within session
  useEffect(() => {
    try {
      sessionStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(selectedBagIds));
    } catch {
      // Ignore storage errors
    }
  }, [selectedBagIds]);

  // Automatically remove any bag service hidden/removed in Admin when live public/services syncs
  useEffect(() => {
    if (publishedServices.length === 0) return;
    const validIds = new Set(publishedServices.map((item) => item.id));
    setSelectedBagIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [publishedServices]);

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
      const parsed = parseLocationRoute();
      setCurrentRoute(parsed.route);
      if (parsed.route === 'slots' && parsed.serviceParam) {
        setBookingServiceId(parsed.serviceParam);
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', syncRouteFromLocation);
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromLocation);
      window.removeEventListener('popstate', syncRouteFromLocation);
    };
  }, []);

  const handleNavigate = useCallback((route: AppRoute, querySuffix?: string) => {
    setCurrentRoute(route);
    const nextHash = querySuffix ? `#${route}?${querySuffix}` : `#${route}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const handleToggleSave = (id: string) => {
    setSavedLookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Global Bag actions shared across Menu, Home, and Booking Page
  const handleToggleBagItem = useCallback((id: string) => {
    setSelectedBagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleClearBag = useCallback(() => {
    setSelectedBagIds([]);
    setBookingBagSelection(null);
  }, []);

  const selectedBagItems = useMemo(() => {
    const byId = new Map(publishedServices.map((item) => [item.id, item]));
    return selectedBagIds
      .map((id) => byId.get(id))
      .filter((item): item is CatalogServiceRecord => Boolean(item));
  }, [selectedBagIds, publishedServices]);

  const bagEstimatedTotal = useMemo(
    () => selectedBagItems.reduce((sum, item) => sum + item.price, 0),
    [selectedBagItems]
  );

  const bagTotalMinutes = useMemo(
    () => selectedBagItems.reduce((sum, item) => sum + item.estimatedMinutes, 0),
    [selectedBagItems]
  );

  const bagHasOnwardsItem = useMemo(
    () => selectedBagItems.some((item) => item.isOnwards),
    [selectedBagItems]
  );

  const bagQuickAddOns = useMemo(() => {
    return QUICK_ADDON_PRIORITY_IDS.filter((id) => !selectedBagIds.includes(id))
      .map((id) => publishedServices.find((item) => item.id === id))
      .filter((item): item is CatalogServiceRecord => Boolean(item))
      .slice(0, 3);
  }, [selectedBagIds, publishedServices]);

  const bagWhatsappMessage = useMemo(() => {
    if (selectedBagItems.length === 0) return '';
    const lines = selectedBagItems.map(
      (item, index) =>
        `${index + 1}. ${getLocalizedServiceName(item, portalLang)} (${formatServicePriceLocalized(
          item.price,
          Boolean(item.isOnwards),
          portalLang
        )})`
    );
    return [
      portalLang === 'ta'
        ? 'வணக்கம் BE BLUSH ஆம்பூர், கீழ்க்காணும் சேவைகளை முன்பதிவு செய்ய விரும்புகிறேன்:'
        : 'Hi BE BLUSH Ambur, I would like to book the following services:',
      ...lines,
      `${portalLang === 'ta' ? 'மதிப்பீடு' : 'Estimated Total'}: ${formatInr(bagEstimatedTotal)}${
        bagHasOnwardsItem ? (portalLang === 'ta' ? ' முதல்' : ' onwards') : ''
      } (~${formatEstimatedDuration(bagTotalMinutes)})`,
    ].join('\n');
  }, [selectedBagItems, bagEstimatedTotal, bagHasOnwardsItem, bagTotalMinutes, portalLang]);

  const handleOpenLiveBooking = (preselectedService?: string, serviceDisplayName?: string) => {
    const targetVal = preselectedService ?? '';
    setBookingServiceId(targetVal);

    // If a specific catalog service was passed, ensure it is in the shared bag too
    if (targetVal) {
      const exactCatalogItem = publishedServices.find((item) => item.id === targetVal);
      if (exactCatalogItem) {
        setSelectedBagIds((prev) =>
          prev.includes(exactCatalogItem.id) ? prev : [...prev, exactCatalogItem.id]
        );
      }
    }

    setBookingNotes(
      serviceDisplayName && serviceDisplayName !== targetVal
        ? `Requested service: ${serviceDisplayName}`
        : ''
    );
    setBookingBagSelection(null);
    const queryLabel = serviceDisplayName || targetVal;
    const querySuffix = queryLabel
      ? `service=${encodeURIComponent(queryLabel)}`
      : undefined;
    handleNavigate('slots', querySuffix);
  };

  const handleProceedGlobalBagBooking = () => {
    setBagOpen(false);
    if (currentRoute === 'slots') {
      // Already on Booking Page -> scroll directly to Step 3 with confirmed services & estimated time
      setFocusStep3Tick((t) => t + 1);
      return;
    }
    setBookingServiceId('');
    setBookingBagSelection(null);
    handleNavigate('slots');
    // Briefly allow mount, then focus Step 3 if user came directly from Bag confirmation
    window.setTimeout(() => {
      setFocusStep3Tick((t) => t + 1);
    }, 320);
  };

  const handleBookLook = (look: GalleryLook) => {
    setSelectedLook(null);
    handleOpenLiveBooking(look.inquiryValue, look.title);
  };

  // Phase 1 Client Requirements Portal (#onboarding)
  if (currentRoute === 'onboarding' && primaryPilotSubmission) {
    return (
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center text-sm text-on-surface-variant">
                Loading requirements portal...
              </div>
            }
          >
            <ClientRequirementsPortal
              lang={portalLang}
              onChangeLang={handleChangeLang}
              submission={primaryPilotSubmission}
              onUpdateSubmission={handleUpdatePrimarySubmission}
              onSaveDraft={handlePersistSubmission}
              onOpenInternalReview={() => handleNavigate('review')}
              onOpenPrototype={() => handleNavigate('home')}
            />
          </Suspense>
        </ErrorBoundary>
      </MotionConfig>
    );
  }

  // Phase 1 Internal Administrator Requirements Review Desk (#review)
  if (currentRoute === 'review') {
    return (
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center text-sm text-on-surface-variant">
                Loading review desk...
              </div>
            }
          >
            <AdminReviewPortal
              lang={portalLang}
              onChangeLang={handleChangeLang}
              submissions={submissions}
              onSaveSubmission={(next) => handlePersistSubmission(next)}
              onAddDemoSample={handleAddDemoSample}
              onOpenClientPortal={() => handleNavigate('onboarding')}
              onOpenPrototype={() => handleNavigate('home')}
            />
          </Suspense>
        </ErrorBoundary>
      </MotionConfig>
    );
  }

  const hasDedicatedChrome = currentRoute === 'slots' || currentRoute === 'admin';
  const isPublicCustomerRoute = currentRoute !== 'admin';

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <div className="min-h-screen flex flex-col bg-surface text-on-surface">
          {/* Signature Luxury Emerald & Gold Opening Curtain Intro */}
          <OpeningGlowIntro
            visible={showOpeningIntro}
            lang={portalLang}
            onFinish={() => setShowOpeningIntro(false)}
          />

          {!hasDedicatedChrome && (
            <Header
              currentRoute={currentRoute}
              lang={portalLang}
              onChangeLang={handleChangeLang}
              onNavigate={handleNavigate}
              onOpenBooking={handleOpenLiveBooking}
              transparentOverHero={currentRoute === 'home'}
            />
          )}

          <main className="flex-1 w-full">
            <AnimatePresence mode="wait">
              <PageTransition routeKey={currentRoute}>
                {currentRoute === 'home' && (
                  <HomePage
                    lang={portalLang}
                    onChangeLang={handleChangeLang}
                    onNavigate={handleNavigate}
                    onOpenBooking={handleOpenLiveBooking}
                    selectedBagIds={selectedBagIds}
                    onToggleBagItem={handleToggleBagItem}
                  />
                )}
                {currentRoute !== 'home' && currentRoute !== 'admin' && (
                  <Suspense
                    fallback={
                      <div className="max-w-2xl mx-auto px-4 py-20 text-center text-sm text-[#65736C]">
                        {portalLang === 'ta' ? 'ஏற்றுகிறது...' : 'Loading...'}
                      </div>
                    }
                  >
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
                        selectedBagIds={selectedBagIds}
                        onToggleBagItem={handleToggleBagItem}
                        onOpenBag={() => setBagOpen(true)}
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
                      <ExpressBookingPage
                        lang={portalLang}
                        onChangeLang={handleChangeLang}
                        preselectedServiceId={bookingServiceId}
                        preselectedNotes={bookingNotes}
                        bagServiceIds={selectedBagIds}
                        onClearBag={handleClearBag}
                        onBackHome={() => handleNavigate('home')}
                      />
                    )}
                  </Suspense>
                )}
                {currentRoute === 'admin' && (
                  <Suspense
                    fallback={
                      <div className="max-w-[1440px] mx-auto px-5 lg:px-12 py-20 text-center text-sm text-on-surface-variant">
                        Loading studio owner desk...
                      </div>
                    }
                  >
                    <AdminDashboard
                      lang={portalLang}
                      onChangeLang={handleChangeLang}
                      onBackHome={() => handleNavigate('home')}
                    />
                  </Suspense>
                )}
              </PageTransition>
            </AnimatePresence>
          </main>

          {!hasDedicatedChrome && (
            <Footer
              lang={portalLang}
              onNavigate={handleNavigate}
              onOpenBooking={() => handleOpenLiveBooking()}
            />
          )}

          {!hasDedicatedChrome && (
            <MobileBottomNav
              lang={portalLang}
              currentRoute={currentRoute}
              hasBagItems={selectedBagIds.length > 0}
              onNavigate={handleNavigate}
              onOpenBooking={() => handleOpenLiveBooking()}
            />
          )}

          {/* Global Shared Multi-Service Bag — Hidden on Express Booking route */}
          {isPublicCustomerRoute &&
            currentRoute !== 'slots' &&
            (selectedBagIds.length > 0 || bagOpen) && (
              <Suspense fallback={null}>
                <BookingBagSheet
                  lang={portalLang}
                  selectedItems={selectedBagItems}
                  quickAddOns={bagQuickAddOns}
                  estimatedTotal={bagEstimatedTotal}
                  totalMinutes={bagTotalMinutes}
                  hasOnwardsItem={bagHasOnwardsItem}
                  whatsappMessage={bagWhatsappMessage}
                  bagOpen={bagOpen}
                  isOnBookingPage={false}
                  onSetBagOpen={setBagOpen}
                  onToggleItem={handleToggleBagItem}
                  onClearAll={handleClearBag}
                  onProceedBooking={handleProceedGlobalBagBooking}
                />
              </Suspense>
            )}

          {selectedLook && (
            <Suspense fallback={null}>
              <LookDetailModal
                look={selectedLook}
                isSaved={savedLookIds.includes(selectedLook.id)}
                onToggleSave={handleToggleSave}
                onClose={() => setSelectedLook(null)}
                onBookLook={handleBookLook}
              />
            </Suspense>
          )}
        </div>
      </ErrorBoundary>
    </MotionConfig>
  );
}

export default App;
