import React, { useMemo, useState } from 'react';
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
  hasLegacyCatalogueDraft,
  MAX_CATALOG_SERVICES,
  filterPublishedCatalogServices,
  formatServicePriceDisplay,
  formatServicePriceLocalized,
  getLocalizedCategoryLabel,
  getLocalizedServiceBenefit,
  getLocalizedServiceName,
  SaveCatalogServiceInput,
  sortServicesByOrder,
} from '../../lib/servicesCatalog';
import { planCatalogueChanges } from '../../lib/catalogueChangePlan';
import { useCatalogueDraftWorkspace } from '../../features/studio-os/hooks/useCatalogueDraftWorkspace';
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
  const draftWorkspace = useCatalogueDraftWorkspace(reloadSignal);
  const { workspace, loading, error } = draftWorkspace;
  const liveServices = workspace?.current ?? [];
  const draftServices = workspace?.draft ?? [];
  const canEdit = Boolean(workspace && !loading && !error);
  const plan = useMemo(() => workspace
    ? planCatalogueChanges(workspace.base, workspace.draft, workspace.current)
    : null, [workspace]);
  const hasChanges = Boolean(plan && (plan.changes.length || plan.issues.length));
  const [legacyDraftExists] = useState(hasLegacyCatalogueDraft);
  const copy = lang === 'ta' ? {
    draftOnly: 'வரைவு மட்டும். வெளியிடும் வசதி தற்போது முடக்கப்பட்டுள்ளது.',
    session: 'இந்த நிர்வாக அமர்வில் மட்டுமே வரைவு இருக்கும். பக்கத்தை மீண்டும் ஏற்றினால் அல்லது வெளியேறினால் வரைவு அழியும்.',
    legacy: 'பழைய வரைவு பாதுகாக்கப்பட்டுள்ளது; சரிபார்க்கப்பட்ட அடிப்படை இல்லாததால் தானாக ஏற்றப்படவில்லை.',
    conflict: 'சேவையில் முரண்பாடு உள்ளது. வெளியிடுவதற்கு முன் சரிபார்க்கவும்.',
    review: 'வரைவு மாற்றங்கள்', saved: 'வரைவில் சேமிக்கப்பட்டது', unavailable: 'பட்டியலைப் புதுப்பிக்கவும்',
    publishBlocked: 'வெளியீடு முடக்கப்பட்டது', archive: 'மறைக்க வரைவு', restore: 'காட்ட வரைவு',
    archiveTitle: 'சேவையை மறைக்கவா?', archiveBody: 'இது வரைவு மாற்றம் மட்டுமே. சேவை அல்லது பழைய முன்பதிவுகள் நீக்கப்படாது.',
    proposed: 'முன்மொழியப்பட்டவை', live: 'வெளியிடப்பட்டவை', changes: 'வரைவு மாற்றங்கள்',
    invalid: 'பெயர், முழு எண் விலை மற்றும் 5–480 நிமிட கால அளவைச் சரிபார்க்கவும்.',
    duplicate: 'இந்த சேவை அடையாளம் ஏற்கனவே உள்ளது.',
    limit: 'சேவை வரம்பை அடைந்துவிட்டீர்கள்.',
    closeUnsaved: 'சேமிக்காத படிவ மாற்றங்களை கைவிடவா?',
  } : {
    draftOnly: 'Draft only. Live publishing is temporarily disabled pending the safe publishing workflow.',
    session: 'Drafts stay in this administrator session only. Reloading the browser or signing out discards them.',
    legacy: 'A legacy draft is preserved but not imported because it has no verified base snapshot.',
    conflict: 'Catalogue conflicts detected. Review before any future publication.',
    review: 'Draft change review', saved: 'Saved to draft', unavailable: 'Refresh the verified catalogue',
    publishBlocked: 'Publishing disabled', archive: 'Stage hide', restore: 'Stage show',
    archiveTitle: 'Stage service unpublishing?', archiveBody: 'This changes the draft only. No service or historical booking will be deleted.',
    proposed: 'Proposed services', live: 'Live published', changes: 'Draft changes',
    invalid: 'Check the name, whole-number price and duration of 5–480 minutes.',
    duplicate: 'This service ID already exists.',
    limit: 'The supported catalogue limit has been reached.',
    closeUnsaved: 'Discard unsaved form changes?',
  };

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
  const [pendingDiscard, setPendingDiscard] = useState(false);

  const counts = {
    total: draftServices.length,
    published: liveServices.filter(s => s.published).length,
    draft: plan?.changes.length ?? 0,
  };
  const stageCatalog = (next: CatalogServiceRecord[]) => {
    draftWorkspace.stage(sortServicesByOrder(next));
    onToast(copy.saved);
  };
  const closeForm = () => {
    if (window.confirm(copy.closeUnsaved)) setModalOpen(false);
  };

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
    if (!canEdit) return;
    if (draftServices.length >= MAX_CATALOG_SERVICES) { onToast(copy.limit); return; }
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
    if (!canEdit) return;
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

  const handleTogglePublishedInDraft = (svc: CatalogServiceRecord) => {
    if (!canEdit) return;
    try { stageCatalog(draftServices.map(item => item.id === svc.id ? { ...item, published: !item.published } : item)); }
    catch (err) { onToast(err instanceof Error ? err.message : copy.unavailable); }
  };

  const handleMoveService = (svc: CatalogServiceRecord, direction: -1 | 1) => {
    if (!canEdit) return;
    const sorted = sortServicesByOrder(draftServices);
    const idx = sorted.findIndex(s => s.id === svc.id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
    try { stageCatalog(sorted.map((item, i) => ({ ...item, sortOrder: (i + 1) * 10 }))); }
    catch (err) { onToast(err instanceof Error ? err.message : copy.unavailable); }
  };

  const handleSaveFormToDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!canEdit) { setFormError(copy.unavailable); return; }
    if (formState.name.trim().length < 2 || formState.name.trim().length > 80 ||
        !Number.isInteger(formState.price) || formState.price < 0 || formState.price > 500000 ||
        !Number.isInteger(formState.estimatedMinutes) || formState.estimatedMinutes < 5 || formState.estimatedMinutes > 480) {
      setFormError(copy.invalid);
      return;
    }
    try {
      if (!editingService && draftServices.length >= MAX_CATALOG_SERVICES) throw new Error(copy.limit);
      const built = buildDraftServiceRecord(formState, editingService, draftServices.length);
      if (!editingService && draftServices.some(s => s.id === built.id)) throw new Error(copy.duplicate);
      if (editingService && !draftServices.some(s => s.id === editingService.id)) throw new Error(copy.unavailable);
      stageCatalog(editingService
        ? draftServices.map(item => item.id === built.id ? built : item)
        : [...draftServices, built]);
      setModalOpen(false);
    } catch (err) { setFormError(err instanceof Error ? err.message : copy.invalid); }
  };

  const confirmDeleteFromDraft = () => {
    if (!pendingDelete || !canEdit) return;
    try {
      stageCatalog(draftServices.map(item => item.id === pendingDelete.id ? { ...item, published: false } : item));
      setPendingDelete(null);
    } catch (err) { onToast(err instanceof Error ? err.message : copy.unavailable); }
  };
  const confirmDiscardDraft = () => {
    try { draftWorkspace.discard(); setPendingDiscard(false); onToast(t.draftDiscardBtn); }
    catch (err) { onToast(err instanceof Error ? err.message : copy.unavailable); }
  };

  return (
    <div className="space-y-6">
      {/* Draft / Preview / Publish Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          hasChanges
            ? 'bg-[#fbf6e9] border-[#c59a38]'
            : 'bg-surface-container-lowest border-outline-variant/35'
        }`}
      >
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-on-surface flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                hasChanges ? 'bg-[#c59a38]' : 'bg-[#167A4B]'
              }`}
            />
            <span>
              {hasChanges
                ? `${t.draftUnpublishedBanner} (${(plan?.changes.length ?? 0)})`
                : (workspace ? copy.draftOnly : copy.unavailable)}
            </span>
          </p>
          <p className="text-xs text-on-surface-variant">
            {copy.draftOnly} {copy.session}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!workspace}
            onClick={() => {
              setPreviewLang(lang);
              setPreviewOpen(true);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-outline-variant/50 hover:border-primary text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-primary" />
            <span>{t.draftPreviewBtn}</span>
          </button>

          {hasChanges && (
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => setPendingDiscard(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-error/35 text-xs font-semibold text-error inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.draftDiscardBtn}</span>
            </button>
          )}

          <button
            type="button"
            disabled
            title={copy.draftOnly}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{copy.publishBlocked}</span>
          </button>
        </div>
      </div>

      {legacyDraftExists && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{copy.legacy}</p>}
      {hasChanges && plan && (
        <section className="rounded-xl border border-outline-variant/35 bg-white p-4 space-y-2">
          <h3 className="font-semibold">{copy.review} ({plan.changes.length})</h3>
          {plan.issues.length > 0 && <div role="alert" className="text-sm text-error">{copy.conflict}
            <ul className="list-disc pl-5">{plan.issues.map((issue, i) => <li key={i}>{issue.id}: {issue.kind}</li>)}</ul>
          </div>}
          <ul className="text-sm space-y-1 max-h-60 overflow-y-auto">
            {plan.changes.map(change => <li key={change.id} className="break-words">
              {getLocalizedServiceName(change.after, lang)} — {change.before ? change.fields.join(', ') : (lang === 'ta' ? 'புதிய சேவை' : 'New service')}
            </li>)}
          </ul>
        </section>
      )}

      {/* 3-Card KPI Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 tabular-nums">
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {copy.proposed}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-on-surface mt-1 block">
            {workspace && !loading && !error ? counts.total : '—'}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {copy.live}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-secondary mt-1 block">
            {workspace && !loading && !error ? counts.published : '—'}
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-medium text-on-surface-variant block">
            {copy.changes}
          </span>
          <span className="font-serif-display text-2xl sm:text-3xl font-bold text-[#8c6b1c] mt-1 block">
            {workspace && !loading && !error ? counts.draft : '—'}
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
                {loading ? (lang === 'ta' ? 'ஏற்றுகிறது' : 'Loading') : error ? copy.unavailable : (lang === 'ta' ? 'சரிபார்க்கப்பட்ட பட்டியல்' : 'Verified catalogue')}
              </span>
              <button
                type="button"
                onClick={() => void draftWorkspace.refresh()}
                disabled={loading}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
                <span>{t.refreshData}</span>
              </button>

              <button
                type="button"
                disabled={!canEdit}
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
                    disabled={!canEdit}
                    onClick={() => void handleMoveService(svc, -1)}
                    title="Move Up"
                    className="min-h-[44px] px-2.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-on-surface text-xs font-semibold inline-flex items-center cursor-pointer disabled:opacity-40"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => void handleMoveService(svc, 1)}
                    title="Move Down"
                    className="min-h-[44px] px-2.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-on-surface text-xs font-semibold inline-flex items-center cursor-pointer disabled:opacity-40"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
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
                        <span>{copy.archive}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        <span>{copy.restore}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => openEditModal(svc)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 hover:border-primary text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-primary" />
                    <span>{t.svcEditBtn}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canEdit || !svc.published}
                    onClick={() => setPendingDelete(svc)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-error-container text-error text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{copy.archive}</span>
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
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="w-full sm:max-w-xl bg-white border border-outline-variant/45 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="bg-[#002823] text-white px-5 py-4 flex items-center justify-between gap-3 sticky top-0 z-10">
              <h3 className="font-serif-display text-xl font-semibold">
                {editingService ? t.svcEditTitle : t.svcCreateTitle}
              </h3>
              <button
                type="button"
                onClick={closeForm}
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
                      setFormState((f) => ({ ...f, price: e.target.valueAsNumber }))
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
                        estimatedMinutes: e.target.valueAsNumber,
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
                  disabled={!canEdit}
                  onClick={closeForm}
                  className="w-full sm:flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-surface-container text-on-surface text-sm font-semibold cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!canEdit}
                  className="w-full sm:flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#002823] text-[#e6c770] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'வரைவில் சேமி' : 'Save to draft'}</span>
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
                disabled
                title={copy.draftOnly}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#002823] text-[#e6c770] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{copy.publishBlocked}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmActionModal
        open={Boolean(pendingDelete)}
        title={copy.archiveTitle}
        description={copy.archiveBody}
        subjectSummary={
          pendingDelete ? `${pendingDelete.name} · ${pendingDelete.priceDisplay}` : undefined
        }
        confirmLabel={copy.archive}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={confirmDeleteFromDraft}
        onCancel={() => setPendingDelete(null)}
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


    </div>
  );
};
