import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  SERVICE_MENU_CATEGORIES,
  ServiceCategoryId,
  WaxingVariantId,
} from '../../data/serviceMenuData';
import {
  buildDraftServiceRecord,
  CatalogServiceRecord,
  clearServicesDraftBuffer,
  DEFAULT_CATALOG_SERVICES,
  diffServicesCatalog,
  fetchAllAdminServices,
  filterPublishedCatalogServices,
  formatServicePriceDisplay,
  formatServicePriceLocalized,
  getLocalizedCategoryLabel,
  getLocalizedServiceBenefit,
  getLocalizedServiceName,
  publishAdminServicesCatalog,
  readServicesDraftBuffer,
  SaveCatalogServiceInput,
  sortServicesByOrder,
  writeServicesDraftBuffer,
} from '../../lib/servicesCatalog';
import { ConfirmActionModal } from './ConfirmActionModal';
import { getAdminCopy } from './adminI18n';

interface AdminServicesTabProps {
  lang: PortalLanguage;
  reloadSignal: number;
  onToast: (msg: string) => void;
}

type PublishFilter = 'all' | 'published' | 'draft';

const BOOKING_SERVICE_GROUPS = [
  { id: 'hydrafacial', label: 'Salon Skin / Threading / Spa / Nails' },
  { id: 'keratin', label: 'Salon Hair / Keratin / Blow Dry' },
  { id: 'hd-bridal', label: 'Bridal / Makeup / Saree / Nail Extensions' },
  { id: 'hair-arch', label: 'Bridal & Event Hair Styling' },
];

const QUICK_MINUTE_PRESETS = [15, 30, 45, 60, 90, 150, 180];

export const AdminServicesTab: React.FC<AdminServicesTabProps> = ({
  lang,
  reloadSignal,
  onToast,
}) => {
  const t = getAdminCopy(lang);
  const [liveServices, setLiveServices] = useState<CatalogServiceRecord[]>([]);
  const [draftServices, setDraftServices] = useState<CatalogServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategoryId>('all');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('all');

  // Add / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<CatalogServiceRecord | null>(null);
  const [formState, setFormState] = useState<SaveCatalogServiceInput>({
    name: '',
    nameTa: '',
    categoryId: 'skincare',
    subgroupTitle: 'Clean-Ups & Classic Facials',
    price: 500,
    isOnwards: false,
    qualifier: '',
    waxingVariant: '',
    bookingServiceId: 'hydrafacial',
    estimatedMinutes: 45,
    isRegularEssential: false,
    isEffectivePick: false,
    benefitHint: '',
    benefitHintTa: '',
    published: true,
  });
  const [formError, setFormError] = useState('');

  // Preview Modal (EN & Tamil verification)
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLang, setPreviewLang] = useState<PortalLanguage>(lang);

  // Confirmation modals
  const [pendingDelete, setPendingDelete] = useState<CatalogServiceRecord | null>(null);
  const [pendingSeed, setPendingSeed] = useState(false);
  const [pendingDiscard, setPendingDiscard] = useState(false);
  const [pendingPublish, setPendingPublish] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadServices = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAllAdminServices({ forceRefresh });
        setLiveServices(res.items);
        const bufferedDraft = readServicesDraftBuffer();
        setDraftServices(bufferedDraft && !forceRefresh ? bufferedDraft : res.items);
        setFromCache(res.fromCache);
        if (res.seededNow) {
          onToast(
            lang === 'ta'
              ? `${res.items.length} சேவைகள் public/services-இல் முதன்முறையாக சேமிக்கப்பட்டன.`
              : `Seeded ${res.items.length} default services to public/services.`
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load services.');
      } finally {
        setLoading(false);
      }
    },
    [lang, onToast]
  );

  useEffect(() => {
    void loadServices(false);
  }, [loadServices, reloadSignal]);

  const diffInfo = useMemo(
    () => diffServicesCatalog(draftServices, liveServices),
    [draftServices, liveServices]
  );

  const commitDraftUpdate = (updater: (prev: CatalogServiceRecord[]) => CatalogServiceRecord[]) => {
    setDraftServices((prev) => {
      const next = sortServicesByOrder(updater(prev));
      writeServicesDraftBuffer(next);
      return next;
    });
  };

  const counts = useMemo(() => {
    const published = draftServices.filter((s) => s.published).length;
    const draft = draftServices.length - published;
    return { total: draftServices.length, published, draft };
  }, [draftServices]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return draftServices.filter((s) => {
      if (categoryFilter !== 'all' && s.categoryId !== categoryFilter) return false;
      if (publishFilter === 'published' && !s.published) return false;
      if (publishFilter === 'draft' && s.published) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.nameTa && s.nameTa.toLowerCase().includes(q)) ||
        s.categoryLabel.toLowerCase().includes(q) ||
        s.subgroupTitle.toLowerCase().includes(q) ||
        s.priceDisplay.toLowerCase().includes(q) ||
        (s.qualifier && s.qualifier.toLowerCase().includes(q))
      );
    });
  }, [draftServices, categoryFilter, publishFilter, searchQuery]);

  const previewVisibleServices = useMemo(
    () => filterPublishedCatalogServices(draftServices),
    [draftServices]
  );
  const previewHiddenServices = useMemo(
    () => draftServices.filter((s) => !s.published),
    [draftServices]
  );

  const subgroupSuggestions = useMemo(() => {
    const set = new Set<string>();
    const templateCat = SERVICE_MENU_CATEGORIES.find((c) => c.id === formState.categoryId);
    templateCat?.subgroups.forEach((sg) => set.add(sg.title));
    draftServices
      .filter((s) => s.categoryId === formState.categoryId)
      .forEach((s) => set.add(s.subgroupTitle));
    return Array.from(set);
  }, [formState.categoryId, draftServices]);

  const openCreateModal = () => {
    const defaultCat = categoryFilter !== 'all' ? categoryFilter : 'skincare';
    const templateCat = SERVICE_MENU_CATEGORIES.find((c) => c.id === defaultCat);
    setEditingService(null);
    setFormError('');
    setFormState({
      name: '',
      nameTa: '',
      categoryId: defaultCat,
      subgroupTitle: templateCat?.subgroups[0]?.title || 'Services',
      price: 500,
      isOnwards: false,
      qualifier: '',
      waxingVariant: '',
      bookingServiceId:
        defaultCat === 'hair' ? 'keratin' : defaultCat === 'makeup' ? 'hd-bridal' : 'hydrafacial',
      estimatedMinutes: 45,
      isRegularEssential: false,
      isEffectivePick: false,
      benefitHint: '',
      benefitHintTa: '',
      published: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (svc: CatalogServiceRecord) => {
    setEditingService(svc);
    setFormError('');
    setFormState({
      id: svc.id,
      name: svc.name,
      nameTa: svc.nameTa || '',
      categoryId: svc.categoryId,
      subgroupTitle: svc.subgroupTitle,
      price: svc.price,
      isOnwards: Boolean(svc.isOnwards),
      qualifier: svc.qualifier || '',
      waxingVariant: svc.waxingVariant || '',
      bookingServiceId: svc.bookingServiceId,
      estimatedMinutes: svc.estimatedMinutes,
      isRegularEssential: svc.isRegularEssential,
      isEffectivePick: svc.isEffectivePick,
      benefitHint: svc.benefitHint || '',
      benefitHintTa: svc.benefitHintTa || '',
      published: svc.published,
      sortOrder: svc.sortOrder,
    });
    setModalOpen(true);
  };

  const persistCatalog = async (nextList: CatalogServiceRecord[], toastMsg: string) => {
    setError('');
    setPublishing(true);
    try {
      const saved = await publishAdminServicesCatalog(nextList);
      setLiveServices(saved);
      setDraftServices(saved);
      setFromCache(false);
      onToast(toastMsg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save services to Supabase.';
      setError(msg);
      onToast(msg);
      throw err;
    } finally {
      setPublishing(false);
    }
  };

  const handleTogglePublishedInDraft = async (svc: CatalogServiceRecord) => {
    const nextPublished = !svc.published;
    const nextList = sortServicesByOrder(
      draftServices.map((item) =>
        item.id === svc.id ? { ...item, published: nextPublished } : item
      )
    );
    await persistCatalog(
      nextList,
      `${svc.name} — ${nextPublished ? t.svcPublishedLabel : t.svcDraftLabel}`
    ).catch(() => {});
  };

  const handleMoveService = async (svc: CatalogServiceRecord, direction: -1 | 1) => {
    const sorted = sortServicesByOrder(draftServices);
    const idx = sorted.findIndex((s) => s.id === svc.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    const swapped = [...sorted];
    const tmp = swapped[idx];
    swapped[idx] = swapped[targetIdx];
    swapped[targetIdx] = tmp;
    const reindexed = swapped.map((item, i) => ({ ...item, sortOrder: (i + 1) * 10 }));
    await persistCatalog(
      reindexed,
      lang === 'ta' ? `${svc.name} வரிசை சேமிக்கப்பட்டது.` : `Reordered: ${svc.name}`
    ).catch(() => {});
  };

  const handleSaveFormToDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (formState.name.trim().length < 2) {
      setFormError(lang === 'ta' ? 'சேவை பெயரை உள்ளிடவும்.' : 'Enter a valid service name.');
      return;
    }
    if (!Number.isFinite(formState.price) || formState.price < 0) {
      setFormError(lang === 'ta' ? 'சரியான விலையை உள்ளிடவும்.' : 'Enter a valid price.');
      return;
    }

    try {
      const built = buildDraftServiceRecord(formState, editingService, draftServices.length);
      const exists = draftServices.some((s) => s.id === built.id);
      const nextList = sortServicesByOrder(
        exists
          ? draftServices.map((s) => (s.id === built.id ? built : s))
          : [...draftServices, built]
      );
      await persistCatalog(nextList, `${built.name} (${built.priceDisplay}) — Saved`);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save service.');
    }
  };

  const confirmDeleteFromDraft = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const nextList = sortServicesByOrder(draftServices.filter((item) => item.id !== target.id));
    await persistCatalog(nextList, `${t.svcDeleteBtn}: ${target.name}`).catch(() => {});
    setPendingDelete(null);
  };

  const confirmSeedMissingToDraft = async () => {
    const existingIds = new Set(draftServices.map((s) => s.id));
    const missing = DEFAULT_CATALOG_SERVICES.filter((d) => !existingIds.has(d.id));
    if (missing.length > 0) {
      const nextList = sortServicesByOrder([...draftServices, ...missing]);
      await persistCatalog(
        nextList,
        lang === 'ta'
          ? `${missing.length} இயல்பு சேவைகள் சேமிக்கப்பட்டன.`
          : `Saved ${missing.length} default services.`
      ).catch(() => {});
    } else {
      onToast('All default services are already in your catalog.');
    }
    setPendingSeed(false);
  };

  const confirmDiscardDraft = () => {
    clearServicesDraftBuffer();
    setDraftServices(liveServices);
    setPendingDiscard(false);
    onToast(t.draftDiscardBtn);
  };

  const confirmPublishLive = async () => {
    setPublishing(true);
    try {
      const published = await publishAdminServicesCatalog(draftServices);
      setLiveServices(published);
      setDraftServices(published);
      setFromCache(false);
      setPendingPublish(false);
      onToast(t.publishedServicesToast);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish services.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Draft / Preview / Publish Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          diffInfo.hasChanges
            ? 'bg-[#fbf6e9] border-[#c59a38]'
            : 'bg-surface-container-lowest border-outline-variant/35'
        }`}
      >
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-on-surface flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                diffInfo.hasChanges ? 'bg-[#c59a38]' : 'bg-[#167A4B]'
              }`}
            />
            <span>
              {diffInfo.hasChanges
                ? `${t.draftUnpublishedBanner} (${diffInfo.changedCount})`
                : t.draftLiveSyncedLabel}
            </span>
          </p>
          <p className="text-xs text-on-surface-variant">
            {lang === 'ta'
              ? 'நீங்கள் செய்யும் மாற்றங்கள் "நேரலையில் வெளியிடு" அழுத்தும் வரை பொதுத் தளத்தில் வராது.'
              : 'Your edits stay safely in Draft until you verify Preview and tap Publish Live.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviewLang(lang);
              setPreviewOpen(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-outline-variant/50 hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-primary" />
            <span>{t.draftPreviewBtn}</span>
          </button>

          {diffInfo.hasChanges && (
            <button
              type="button"
              onClick={() => setPendingDiscard(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-error/35 text-xs font-semibold text-error inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.draftDiscardBtn}</span>
            </button>
          )}

          <button
            type="button"
            disabled={publishing}
            onClick={() => setPendingPublish(true)}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{publishing ? t.savingLabel : t.draftPublishBtn}</span>
          </button>
        </div>
      </div>

      {/* 3-Card KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.svcTotalLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-on-surface mt-1 block">
            {counts.total}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.svcPublishedLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-secondary mt-1 block">
            {counts.published}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {t.svcDraftLabel}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8c6b1c] mt-1 block">
            {counts.draft}
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30">
          {error}
        </div>
      )}

      {/* Toolbar & Actions */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-outline-variant/25 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
                {t.servicesTitle}
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">{t.servicesHint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-on-surface-variant hidden md:inline">
                {fromCache ? t.cacheHitBadge : 'public/services Live'}
              </span>
              <button
                type="button"
                onClick={() => void loadServices(true)}
                disabled={loading}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
                <span>{t.refreshData}</span>
              </button>
              <button
                type="button"
                onClick={() => setPendingSeed(true)}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-tertiary" />
                <span>{t.seedDefaultsBtn}</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addServiceBtn}</span>
              </button>
            </div>
          </div>

          {/* Search & Visibility Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.svcSearchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm text-on-surface"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-on-surface-variant cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'published', 'draft'] as PublishFilter[]).map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => setPublishFilter(pf)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    publishFilter === pf
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {pf === 'all'
                    ? t.svcAllFilter
                    : pf === 'published'
                    ? t.svcPublishedLabel
                    : t.svcDraftLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-[#002823] text-[#e6c770]'
                  : 'bg-surface-container-low text-on-surface-variant'
              }`}
            >
              {t.svcAllFilter} ({draftServices.length})
            </button>
            {SERVICE_MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#002823] text-[#e6c770]'
                    : 'bg-surface-container-low text-on-surface-variant'
                }`}
              >
                {getLocalizedCategoryLabel(cat.id, cat.shortLabel, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Service Rows */}
        {loading && draftServices.length === 0 ? (
          <div className="p-10 text-center text-sm text-on-surface-variant">...</div>
        ) : filteredServices.length === 0 ? (
          <div className="p-10 text-center text-sm text-on-surface-variant">
            <Sparkles className="w-7 h-7 text-outline mx-auto mb-2" />
            <p>{t.svcNoMatch}</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/25">
            {filteredServices.map((svc) => (
              <div
                key={svc.id}
                className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 ${
                  !svc.published ? 'bg-surface-container-low/60 opacity-85' : ''
                }`}
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        svc.published
                          ? 'bg-secondary-container text-secondary'
                          : 'bg-[#f7eccd] text-[#7d5f1c]'
                      }`}
                    >
                      {svc.published ? t.svcPublishedLabel : t.svcDraftLabel}
                    </span>
                    <span className="font-semibold text-primary">
                      {getLocalizedCategoryLabel(svc.categoryId, svc.categoryLabel, lang)}
                    </span>
                    <span className="text-on-surface-variant">· {svc.subgroupTitle}</span>
                    {svc.qualifier && (
                      <span className="text-on-surface-variant">· {svc.qualifier}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-on-surface">{svc.name}</h3>
                      {svc.nameTa && (
                        <p className="text-xs text-on-surface-variant">{svc.nameTa}</p>
                      )}
                    </div>
                    <span className="font-serif-display text-xl font-bold text-primary tabular-nums">
                      {formatServicePriceLocalized(svc.price, Boolean(svc.isOnwards), lang)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>~{svc.estimatedMinutes} min</span>
                    </span>
                    {svc.benefitHint && <span className="italic">{svc.benefitHint}</span>}
                  </div>
                </div>

                {/* Large Phone-First Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handleMoveService(svc, -1)}
                    title="Move Up"
                    className="min-h-[44px] px-2.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-on-surface text-xs font-semibold inline-flex items-center cursor-pointer disabled:opacity-40"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handleMoveService(svc, 1)}
                    title="Move Down"
                    className="min-h-[44px] px-2.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-on-surface text-xs font-semibold inline-flex items-center cursor-pointer disabled:opacity-40"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handleTogglePublishedInDraft(svc)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      svc.published
                        ? 'bg-surface-container text-on-surface hover:bg-[#f7eccd]'
                        : 'bg-secondary text-on-secondary'
                    }`}
                  >
                    {svc.published ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        <span>{t.svcHideBtn}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>{t.svcPublishBtn}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(svc)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 hover:border-primary text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-primary" />
                    <span>{t.svcEditBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(svc)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-error-container text-error text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t.svcDeleteBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Phone-First Add / Edit Service Draft Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[65] bg-[#091d16]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-xl bg-white border border-outline-variant/45 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="bg-[#002823] text-white px-5 py-4 flex items-center justify-between gap-3 sticky top-0 z-10">
              <h3 className="font-serif-display text-xl font-semibold">
                {editingService ? t.svcEditTitle : t.svcCreateTitle}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-xl border border-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveFormToDraft}
              className="p-5 space-y-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={formState.name}
                    onChange={(e) => setFormState((f) => ({ ...f, name: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcNameTaLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formState.nameTa || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, nameTa: e.target.value }))}
                    placeholder="தமிழ் பெயர்"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcCategoryLabel}
                  </label>
                  <select
                    value={formState.categoryId}
                    onChange={(e) => {
                      const nextCat = e.target.value as ServiceCategoryId;
                      const catMeta = SERVICE_MENU_CATEGORIES.find((c) => c.id === nextCat);
                      setFormState((f) => ({
                        ...f,
                        categoryId: nextCat,
                        subgroupTitle: catMeta?.subgroups[0]?.title || f.subgroupTitle,
                      }));
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold text-on-surface"
                  >
                    {SERVICE_MENU_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcSubgroupLabel}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    list="subgroup-suggestions"
                    value={formState.subgroupTitle}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, subgroupTitle: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  />
                  <datalist id="subgroup-suggestions">
                    {subgroupSuggestions.map((sg) => (
                      <option key={sg} value={sg} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcPriceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    required
                    value={formState.price}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, price: Math.max(0, Number(e.target.value) || 0) }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold tabular-nums text-on-surface"
                  />
                  <span className="text-[11px] text-primary font-semibold mt-1 block">
                    {formatServicePriceDisplay(formState.price, formState.isOnwards)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcMinutesLabel}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={480}
                    step={5}
                    required
                    value={formState.estimatedMinutes}
                    onChange={(e) =>
                      setFormState((f) => ({
                        ...f,
                        estimatedMinutes: Math.max(5, Math.min(480, Number(e.target.value) || 30)),
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold tabular-nums text-on-surface"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {QUICK_MINUTE_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFormState((f) => ({ ...f, estimatedMinutes: m }))}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                          formState.estimatedMinutes === m
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcQualifierLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={formState.qualifier || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, qualifier: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Booking Flow / Chair Mapping
                  </label>
                  <select
                    value={formState.bookingServiceId}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, bookingServiceId: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  >
                    {BOOKING_SERVICE_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formState.categoryId === 'skincare' && (
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Waxing Variant (optional)
                  </label>
                  <select
                    value={formState.waxingVariant || ''}
                    onChange={(e) =>
                      setFormState((f) => ({
                        ...f,
                        waxingVariant: e.target.value as WaxingVariantId | '',
                      }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  >
                    <option value="">Not a waxing item</option>
                    <option value="hot">Hot Wax</option>
                    <option value="flavour">Flavour Wax</option>
                    <option value="rollon">Roll-On Wax</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcBenefitLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={formState.benefitHint || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, benefitHint: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    {t.svcBenefitTaLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={formState.benefitHintTa || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, benefitHintTa: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
                  />
                </div>
              </div>

              {/* Large Toggle Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 flex items-center gap-2.5 text-xs font-semibold text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.published}
                    onChange={(e) => setFormState((f) => ({ ...f, published: e.target.checked }))}
                    className="w-4 h-4 accent-primary"
                  />
                  <span>{t.svcVisibleToggle}</span>
                </label>

                <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 flex items-center gap-2.5 text-xs font-semibold text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isOnwards}
                    onChange={(e) => setFormState((f) => ({ ...f, isOnwards: e.target.checked }))}
                    className="w-4 h-4 accent-primary"
                  />
                  <span>{t.svcOnwardsLabel}</span>
                </label>

                <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 flex items-center gap-2.5 text-xs font-semibold text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isRegularEssential}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, isRegularEssential: e.target.checked }))
                    }
                    className="w-4 h-4 accent-primary"
                  />
                  <span>{t.svcRegularToggle}</span>
                </label>

                <label className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/35 flex items-center gap-2.5 text-xs font-semibold text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isEffectivePick}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, isEffectivePick: e.target.checked }))
                    }
                    className="w-4 h-4 accent-primary"
                  />
                  <span>{t.svcEffectiveToggle}</span>
                </label>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-error bg-error-container px-3 py-2 rounded-xl">
                  {formError}
                </p>
              )}

              <div className="sticky bottom-0 bg-surface-container-lowest flex flex-col-reverse sm:flex-row gap-2.5 pt-3 pb-2 border-t border-outline-variant/25">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => setModalOpen(false)}
                  className="w-full sm:flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-surface-container text-on-surface text-sm font-semibold cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={publishing}
                  className="w-full sm:flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#002823] text-[#e6c770] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{publishing ? (lang === 'ta' ? 'சேமிக்கிறது…' : 'Saving…') : t.svcSaveBtn}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Bilingual EN / Tamil Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#091d16]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-2xl bg-[#FAF8F4] border border-outline-variant/45 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-[#002823] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="font-serif-display text-lg sm:text-xl font-semibold">
                  {t.previewServicesTitle}
                </h3>
                <p className="text-xs text-[#e6c770] tabular-nums">
                  {previewVisibleServices.length} {t.svcPublishedLabel} ·{' '}
                  {previewHiddenServices.length} {t.previewHiddenOmittedLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                      previewLang === 'en' ? 'bg-[#e6c770] text-[#002823]' : 'text-white'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('ta')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                      previewLang === 'ta' ? 'bg-[#e6c770] text-[#002823]' : 'text-white'
                    }`}
                  >
                    தமிழ்
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="w-10 h-10 rounded-xl border border-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {previewHiddenServices.length > 0 && (
                <div className="rounded-xl bg-[#f7eccd]/70 border border-[#d6ad45] p-3 text-xs space-y-1">
                  <p className="font-bold text-[#7d5f1c]">
                    {t.previewHiddenOmittedLabel} ({previewHiddenServices.length}):
                  </p>
                  <p className="text-[#635a52]">
                    {previewHiddenServices
                      .slice(0, 10)
                      .map((s) => getLocalizedServiceName(s, previewLang))
                      .join(', ')}
                    {previewHiddenServices.length > 10 ? '...' : ''}
                  </p>
                </div>
              )}

              <div className="divide-y divide-[#E6DEC8] bg-white border border-[#E6DEC8] rounded-xl overflow-hidden">
                {previewVisibleServices.slice(0, 40).map((svc) => (
                  <div
                    key={svc.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#13221B] truncate">
                        {getLocalizedServiceName(svc, previewLang)}
                      </p>
                      <p className="text-xs text-[#4E5852]">
                        {getLocalizedCategoryLabel(svc.categoryId, svc.categoryLabel, previewLang)} ·{' '}
                        ~{svc.estimatedMinutes} min
                        {getLocalizedServiceBenefit(svc, previewLang)
                          ? ` · ${getLocalizedServiceBenefit(svc, previewLang)}`
                          : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#062619] tabular-nums shrink-0">
                      {formatServicePriceLocalized(
                        svc.price,
                        Boolean(svc.isOnwards),
                        previewLang
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-outline-variant/25 bg-white flex flex-wrap gap-2 justify-end shrink-0">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-container text-xs font-semibold text-on-surface cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewOpen(false);
                  setPendingPublish(true);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{t.draftPublishBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmActionModal
        open={Boolean(pendingDelete)}
        title={t.deleteServiceConfirmTitle}
        description={t.deleteServiceConfirmBody}
        subjectSummary={
          pendingDelete ? `${pendingDelete.name} · ${pendingDelete.priceDisplay}` : undefined
        }
        confirmLabel={t.deleteServiceConfirmCta}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={confirmDeleteFromDraft}
        onCancel={() => setPendingDelete(null)}
      />

      <ConfirmActionModal
        open={pendingSeed}
        title={t.seedConfirmTitle}
        description={t.seedConfirmBody}
        confirmLabel={t.seedConfirmCta}
        cancelLabel={t.cancel}
        tone="primary"
        onConfirm={confirmSeedMissingToDraft}
        onCancel={() => setPendingSeed(false)}
      />

      <ConfirmActionModal
        open={pendingDiscard}
        title={t.draftDiscardConfirmTitle}
        description={t.draftDiscardConfirmBody}
        confirmLabel={t.draftDiscardConfirmCta}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={confirmDiscardDraft}
        onCancel={() => setPendingDiscard(false)}
      />

      <ConfirmActionModal
        open={pendingPublish}
        title={t.publishServicesConfirmTitle}
        description={t.publishServicesConfirmBody}
        subjectSummary={`${counts.published} ${t.svcPublishedLabel} · ${counts.draft} ${t.svcDraftLabel}`}
        confirmLabel={t.publishServicesConfirmCta}
        cancelLabel={t.cancel}
        tone="primary"
        busy={publishing}
        onConfirm={() => void confirmPublishLive()}
        onCancel={() => {
          if (!publishing) setPendingPublish(false);
        }}
      />
    </div>
  );
};
