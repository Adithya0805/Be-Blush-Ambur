import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarOff,
  Clock,
  Eye,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import {
  deleteGalleryItem,
  fetchAdminGalleryItems,
  GalleryRecord,
  toggleGalleryItemPublished,
  uploadAndCreateGalleryItem,
} from '../../lib/galleryService';
import { formatHourLabel, formatPrettyDate, getTodayDateString } from '../../lib/bookingService';
import {
  clearSiteDraftBuffer,
  DEFAULT_STUDIO_OFFERS,
  DEFAULT_STUDIO_SETTINGS,
  fetchAdminStudioSettings,
  formatChairWindowLabel,
  getActivePrimaryOffer,
  getLocalizedHolidayLabel,
  getLocalizedOfferCopy,
  HolidayChairScope,
  publishAdminSiteSettings,
  readSiteDraftBuffer,
  sanitizeStudioSettings,
  serializeSiteForCompare,
  StudioHoliday,
  StudioOffer,
  StudioSettingsRecord,
  writeSiteDraftBuffer,
} from '../../lib/studioSettings';
import { ConfirmActionModal } from './ConfirmActionModal';
import { getAdminCopy } from './adminI18n';

interface AdminSettingsTabProps {
  lang: PortalLanguage;
  reloadSignal: number;
  onToast: (msg: string) => void;
}

const SALON_OPEN_OPTIONS = [9, 10, 11, 12];
const SALON_CLOSE_OPTIONS = [17, 18, 19, 20, 21];
const BRIDAL_OPEN_OPTIONS = [4, 5, 6, 7, 8, 9];
const BRIDAL_CLOSE_OPTIONS = [17, 18, 19, 20, 21];

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  lang,
  reloadSignal,
  onToast,
}) => {
  const t = getAdminCopy(lang);
  const todayStr = getTodayDateString();

  const [liveSite, setLiveSite] = useState<StudioSettingsRecord>(DEFAULT_STUDIO_SETTINGS);
  const [form, setForm] = useState<StudioSettingsRecord>(DEFAULT_STUDIO_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');

  // Add holiday inputs
  const [newHolidayDate, setNewHolidayDate] = useState(todayStr);
  const [newHolidayLabel, setNewHolidayLabel] = useState('');
  const [newHolidayLabelTa, setNewHolidayLabelTa] = useState('');
  const [newHolidayScope, setNewHolidayScope] = useState<HolidayChairScope>('all');

  // Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLang, setPreviewLang] = useState<PortalLanguage>(lang);

  // Confirmations before Publish / Delete / Discard / Reset
  const [pendingDeleteHoliday, setPendingDeleteHoliday] = useState<StudioHoliday | null>(null);
  const [pendingReset, setPendingReset] = useState(false);
  const [pendingDiscard, setPendingDiscard] = useState(false);
  const [pendingPublish, setPendingPublish] = useState(false);

  // Gallery upload (< 200 KB) & management
  const [galleryItems, setGalleryItems] = useState<GalleryRecord[]>([]);
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCategory, setGalleryCategory] = useState<GalleryRecord['category']>('bridal');
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryUploading, setGalleryUploading] = useState(false);

  const loadSettings = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAdminStudioSettings({ forceRefresh });
        setLiveSite(res.settings);
        const buffered = readSiteDraftBuffer();
        setForm(buffered && !forceRefresh ? buffered : res.settings);
        setFromCache(res.fromCache);
        if (res.seededNow) {
          onToast(
            lang === 'ta'
              ? 'ஸ்டுடியோ விவரங்கள் public/site-இல் முதன்முறையாக சேமிக்கப்பட்டன.'
              : 'Seeded default studio site config to public/site.'
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load public/site.');
      } finally {
        setLoading(false);
      }
    },
    [lang, onToast]
  );

  useEffect(() => {
    void loadSettings(false);
    void fetchAdminGalleryItems()
      .then(setGalleryItems)
      .catch(() => {});
  }, [loadSettings, reloadSignal]);

  const updateDraft = (
    updater: (prev: StudioSettingsRecord) => StudioSettingsRecord
  ) => {
    setForm((prev) => {
      const next = updater(prev);
      writeSiteDraftBuffer(next);
      return next;
    });
  };

  const hasUnpublishedChanges = useMemo(
    () => serializeSiteForCompare(form) !== serializeSiteForCompare(liveSite),
    [form, liveSite]
  );

  const primaryOffer: StudioOffer =
    form.offers[0] ?? DEFAULT_STUDIO_OFFERS[0];

  const updatePrimaryOffer = (patch: Partial<StudioOffer>) => {
    updateDraft((prev) => {
      const base = prev.offers[0] ?? DEFAULT_STUDIO_OFFERS[0];
      const nextOffer: StudioOffer = { ...base, ...patch };
      return {
        ...prev,
        offers: [nextOffer, ...prev.offers.slice(1)],
      };
    });
  };

  const handleAddHolidayToDraft = () => {
    const cleanLabel = newHolidayLabel.trim();
    if (!newHolidayDate || cleanLabel.length < 2) {
      setError(
        lang === 'ta'
          ? 'விடுமுறை தேதி மற்றும் பெயரை உள்ளிடவும்.'
          : 'Enter both a holiday date and name (min 2 chars).'
      );
      return;
    }
    setError('');
    updateDraft((prev) =>
      sanitizeStudioSettings({
        ...prev,
        holidays: [
          ...prev.holidays,
          {
            date: newHolidayDate,
            label: cleanLabel,
            labelTa: newHolidayLabelTa.trim() || undefined,
            chairScope: newHolidayScope,
          },
        ],
      })
    );
    setNewHolidayLabel('');
    setNewHolidayLabelTa('');
    onToast(`${cleanLabel} (${formatPrettyDate(newHolidayDate, lang)}) — ${t.settingsSavedToast}`);
  };

  const confirmDeleteHolidayFromDraft = () => {
    if (!pendingDeleteHoliday) return;
    updateDraft((prev) => ({
      ...prev,
      holidays: prev.holidays.filter(
        (h) =>
          !(
            h.date === pendingDeleteHoliday.date &&
            h.chairScope === pendingDeleteHoliday.chairScope
          )
      ),
    }));
    onToast(`${pendingDeleteHoliday.label} — ${t.svcDeleteBtn}`);
    setPendingDeleteHoliday(null);
  };

  const confirmResetDraftDefaults = () => {
    updateDraft(() => DEFAULT_STUDIO_SETTINGS);
    onToast(t.settingsSavedToast);
    setPendingReset(false);
  };

  const confirmDiscardDraft = () => {
    clearSiteDraftBuffer();
    setForm(liveSite);
    setPendingDiscard(false);
    onToast(t.draftDiscardBtn);
  };

  const confirmPublishSiteLive = async () => {
    setError('');
    setPublishing(true);
    try {
      const saved = await publishAdminSiteSettings(form);
      setLiveSite(saved);
      setForm(saved);
      setFromCache(false);
      setPendingPublish(false);
      onToast(t.publishedSiteToast);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish public/site.');
    } finally {
      setPublishing(false);
    }
  };

  const scopeLabel = (scope: HolidayChairScope) => {
    if (scope === 'salon') return t.settingsScopeSalon;
    if (scope === 'bridal') return t.settingsScopeBridal;
    return t.settingsScopeAll;
  };

  const previewOffer = getActivePrimaryOffer(form);
  const previewOfferLocalized = previewOffer
    ? getLocalizedOfferCopy(previewOffer, previewLang)
    : null;

  return (
    <div className="space-y-6">
      {/* Draft / Preview / Publish Banner */}
      <div
        className={`sticky top-2 z-20 shadow-sm rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          hasUnpublishedChanges
            ? 'bg-[#fbf6e9] border-[#c59a38]'
            : 'bg-surface-container-lowest border-outline-variant/35'
        }`}
      >
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-on-surface flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                hasUnpublishedChanges ? 'bg-[#c59a38]' : 'bg-[#167A4B]'
              }`}
            />
            <span>
              {hasUnpublishedChanges ? t.draftUnpublishedBanner : t.draftLiveSyncedLabel}
            </span>
          </p>
          <p className="text-xs text-on-surface-variant">{t.settingsHint}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-on-surface-variant hidden md:inline">
            {fromCache ? t.cacheHitBadge : 'public/site Live'}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadSettings(true)}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-outline-variant/45 text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`} />
            <span>{t.refreshData}</span>
          </button>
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

          {hasUnpublishedChanges && (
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

      {error && (
        <div role="alert" className="p-4 rounded-2xl text-xs text-error bg-error-container border border-error/30">
          {error}
        </div>
      )}

      {/* Working Hours */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <h3 className="font-serif-display text-lg font-semibold text-on-surface">
              {t.settingsHoursHeading}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setPendingReset(true)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-on-surface inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-tertiary" />
            <span>{t.settingsResetBtn}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant/35 space-y-3">
            <p className="text-xs font-semibold text-[#003b35]">{t.settingsSalonHours}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {t.settingsOpenLabel}
                </label>
                <select
                  value={form.salonOpenHour}
                  onChange={(e) => {
                    const nextOpen = Number(e.target.value);
                    updateDraft((f) => ({
                      ...f,
                      salonOpenHour: nextOpen,
                      salonCloseHour: Math.max(f.salonCloseHour, nextOpen + 1),
                    }));
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-outline-variant/45 text-xs font-semibold tabular-nums"
                >
                  {SALON_OPEN_OPTIONS.map((hr) => (
                    <option key={hr} value={hr}>
                      {formatHourLabel(hr)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {t.settingsCloseLabel}
                </label>
                <select
                  value={form.salonCloseHour}
                  onChange={(e) =>
                    updateDraft((f) => ({ ...f, salonCloseHour: Number(e.target.value) }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-outline-variant/45 text-xs font-semibold tabular-nums"
                >
                  {SALON_CLOSE_OPTIONS.filter((hr) => hr > form.salonOpenHour).map((hr) => (
                    <option key={hr} value={hr}>
                      {formatHourLabel(hr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#fbf6e9]/65 border border-[#d6ad45]/45 space-y-3">
            <p className="text-xs font-semibold text-[#8c6b1c]">{t.settingsBridalHours}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {t.settingsOpenLabel}
                </label>
                <select
                  value={form.bridalOpenHour}
                  onChange={(e) => {
                    const nextOpen = Number(e.target.value);
                    updateDraft((f) => ({
                      ...f,
                      bridalOpenHour: nextOpen,
                      bridalCloseHour: Math.max(f.bridalCloseHour, nextOpen + 1),
                    }));
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#d6ad45]/45 text-xs font-semibold tabular-nums"
                >
                  {BRIDAL_OPEN_OPTIONS.map((hr) => (
                    <option key={hr} value={hr}>
                      {formatHourLabel(hr)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                  {t.settingsCloseLabel}
                </label>
                <select
                  value={form.bridalCloseHour}
                  onChange={(e) =>
                    updateDraft((f) => ({ ...f, bridalCloseHour: Number(e.target.value) }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#d6ad45]/45 text-xs font-semibold tabular-nums"
                >
                  {BRIDAL_CLOSE_OPTIONS.filter((hr) => hr > form.bridalOpenHour).map((hr) => (
                    <option key={hr} value={hr}>
                      {formatHourLabel(hr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Offers Banner Editor */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                {t.settingsOffersHeading}
              </h3>
            </div>
            <p className="text-xs text-on-surface-variant mt-0.5">{t.settingsOffersHint}</p>
          </div>

          <button
            type="button"
            onClick={() => updatePrimaryOffer({ enabled: !primaryOffer.enabled })}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              primaryOffer.enabled
                ? 'bg-secondary text-on-secondary'
                : 'bg-[#f7eccd] text-[#7d5f1c]'
            }`}
          >
            {primaryOffer.enabled ? t.svcPublishedLabel : t.svcDraftLabel}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferKickerEn}
            </label>
            <input
              type="text"
              maxLength={60}
              value={primaryOffer.kickerEn}
              onChange={(e) => updatePrimaryOffer({ kickerEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferKickerTa}
            </label>
            <input
              type="text"
              maxLength={80}
              value={primaryOffer.kickerTa}
              onChange={(e) => updatePrimaryOffer({ kickerTa: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferTitleEn}
            </label>
            <input
              type="text"
              maxLength={90}
              value={primaryOffer.titleEn}
              onChange={(e) => updatePrimaryOffer({ titleEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferTitleTa}
            </label>
            <input
              type="text"
              maxLength={110}
              value={primaryOffer.titleTa}
              onChange={(e) => updatePrimaryOffer({ titleTa: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferHighlightEn}
            </label>
            <input
              type="text"
              maxLength={60}
              value={primaryOffer.highlightEn}
              onChange={(e) => updatePrimaryOffer({ highlightEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferHighlightTa}
            </label>
            <input
              type="text"
              maxLength={80}
              value={primaryOffer.highlightTa}
              onChange={(e) => updatePrimaryOffer({ highlightTa: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm font-semibold text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferSubtitleEn}
            </label>
            <input
              type="text"
              maxLength={180}
              value={primaryOffer.subtitleEn}
              onChange={(e) => updatePrimaryOffer({ subtitleEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferSubtitleTa}
            </label>
            <input
              type="text"
              maxLength={200}
              value={primaryOffer.subtitleTa}
              onChange={(e) => updatePrimaryOffer({ subtitleTa: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferCtaEn}
            </label>
            <input
              type="text"
              maxLength={48}
              value={primaryOffer.ctaEn}
              onChange={(e) => updatePrimaryOffer({ ctaEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsOfferCtaTa}
            </label>
            <input
              type="text"
              maxLength={60}
              value={primaryOffer.ctaTa}
              onChange={(e) => updatePrimaryOffer({ ctaTa: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>
        </div>
      </section>

      {/* Studio Contact & Details */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <h3 className="font-serif-display text-lg font-semibold text-on-surface">
            {t.settingsDetailsHeading}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsStudioName}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.studioName}
              onChange={(e) => updateDraft((f) => ({ ...f, studioName: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsPhonePrimary}
            </label>
            <input
              type="text"
              required
              maxLength={24}
              value={form.phonePrimary}
              onChange={(e) => updateDraft((f) => ({ ...f, phonePrimary: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm tabular-nums text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsPhoneSecondary}
            </label>
            <input
              type="text"
              maxLength={24}
              value={form.phoneSecondary}
              onChange={(e) => updateDraft((f) => ({ ...f, phoneSecondary: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm tabular-nums text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsWhatsappNum}
            </label>
            <input
              type="text"
              required
              maxLength={15}
              value={form.whatsappNumber}
              onChange={(e) => updateDraft((f) => ({ ...f, whatsappNumber: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm tabular-nums text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsCityShort}
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={form.cityShort}
              onChange={(e) => updateDraft((f) => ({ ...f, cityShort: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsAddress}
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={form.addressLine}
              onChange={(e) => updateDraft((f) => ({ ...f, addressLine: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-sm text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsInstagramHandle}
            </label>
            <input
              type="text"
              maxLength={64}
              value={form.instagramHandle}
              onChange={(e) => updateDraft((f) => ({ ...f, instagramHandle: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsInstagramUrl}
            </label>
            <input
              type="url"
              maxLength={200}
              value={form.instagramUrl}
              onChange={(e) => updateDraft((f) => ({ ...f, instagramUrl: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsMapsUrl}
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.mapsUrl}
              onChange={(e) => updateDraft((f) => ({ ...f, mapsUrl: e.target.value }))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsTaglineEn}
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={form.taglineEn}
              onChange={(e) => updateDraft((f) => ({ ...f, taglineEn: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              {t.settingsTaglineTa}
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={form.taglineTa}
              onChange={(e) => updateDraft((f) => ({ ...f, taglineTa: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs text-on-surface"
            />
          </div>
        </div>
      </section>

      {/* Studio Holidays */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-primary" />
            <h3 className="font-serif-display text-lg font-semibold text-on-surface">
              {t.settingsHolidaysHeading} ({form.holidays.length})
            </h3>
          </div>
          <p className="text-xs text-on-surface-variant mt-0.5">{t.settingsHolidaysHint}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              {t.settingsHolidayDate}
            </label>
            <input
              type="date"
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              {t.settingsHolidayName}
            </label>
            <input
              type="text"
              maxLength={60}
              value={newHolidayLabel}
              onChange={(e) => setNewHolidayLabel(e.target.value)}
              placeholder="Pongal / Deepavali"
              className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              {t.settingsHolidayNameTa}
            </label>
            <input
              type="text"
              maxLength={80}
              value={newHolidayLabelTa}
              onChange={(e) => setNewHolidayLabelTa(e.target.value)}
              placeholder="பொங்கல் விடுமுறை"
              className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
              {t.settingsHolidayScope}
            </label>
            <select
              value={newHolidayScope}
              onChange={(e) => setNewHolidayScope(e.target.value as HolidayChairScope)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold"
            >
              <option value="all">{t.settingsScopeAll}</option>
              <option value="salon">{t.settingsScopeSalon}</option>
              <option value="bridal">{t.settingsScopeBridal}</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleAddHolidayToDraft}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.settingsAddHolidayBtn}</span>
            </button>
          </div>
        </div>

        {form.holidays.length === 0 ? (
          <p className="text-xs text-on-surface-variant py-3 text-center">
            {t.settingsNoHolidays}
          </p>
        ) : (
          <div className="divide-y divide-outline-variant/25 border border-outline-variant/30 rounded-xl overflow-hidden">
            {form.holidays.map((h) => (
              <div
                key={`${h.date}_${h.chairScope}`}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-surface/40"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {h.label}
                    {h.labelTa ? ` (${h.labelTa})` : ''}
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {formatPrettyDate(h.date, lang)} · {scopeLabel(h.chairScope)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDeleteHoliday(h)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-error-container text-error text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.svcDeleteBtn}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gallery Upload (< 200 KB) & Management */}
      <section className="bg-surface-container-lowest border border-outline-variant/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="font-serif-display text-lg font-semibold text-on-surface">
            {lang === 'ta' ? 'கேலரி புகைப்படங்கள் (200 KB-க்குள்)' : 'Studio Gallery (< 200 KB Auto-Compressed)'}
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {lang === 'ta'
              ? 'படங்கள் 200 KB-க்குள் சுருக்கப்பட்டு Supabase Storage-இல் பதிவேற்றப்படும்.'
              : 'Photos are automatically compressed under 200 KB before uploading to Supabase Storage.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={galleryTitle}
            onChange={(e) => setGalleryTitle(e.target.value)}
            placeholder={lang === 'ta' ? 'படத்தின் தலைப்பு' : 'Look title (e.g. Muhurtham Bridal)'}
            className="min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs"
          />
          <select
            value={galleryCategory}
            onChange={(e) => setGalleryCategory(e.target.value as GalleryRecord['category'])}
            className="min-h-[44px] px-3 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs font-semibold"
          >
            <option value="bridal">Bridal</option>
            <option value="hair">Hair</option>
            <option value="skincare">Skincare</option>
            <option value="transformations">Transformations</option>
            <option value="salon">Salon</option>
          </select>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setGalleryFile(e.target.files?.[0] ?? null)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/45 text-xs"
          />
        </div>

        <button
          type="button"
          disabled={galleryUploading || !galleryFile || !galleryTitle.trim()}
          onClick={async () => {
            if (!galleryFile || !galleryTitle.trim()) return;
            setGalleryUploading(true);
            try {
              const created = await uploadAndCreateGalleryItem({
                file: galleryFile,
                title: galleryTitle,
                category: galleryCategory,
                categoryLabel: galleryCategory.toUpperCase(),
              });
              setGalleryItems((prev) => [created, ...prev]);
              setGalleryTitle('');
              setGalleryFile(null);
              onToast(lang === 'ta' ? 'படம் பதிவேற்றப்பட்டது.' : 'Gallery image uploaded (< 200 KB).');
            } catch (err) {
              onToast(err instanceof Error ? err.message : 'Unable to upload gallery image.');
            } finally {
              setGalleryUploading(false);
            }
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          <span>
            {galleryUploading
              ? lang === 'ta' ? 'பதிவேற்றுகிறது…' : 'Compressing & Uploading…'
              : lang === 'ta' ? 'கேலரியில் சேர்' : 'Compress & Upload Photo'}
          </span>
        </button>

        {galleryItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {galleryItems.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-outline-variant/30 bg-surface/40 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt || item.title}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-[10px] text-on-surface-variant shrink-0">
                      {item.category}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-on-surface truncate">{item.title}</p>
                    <p className="text-[11px] text-on-surface-variant">
                      {item.category} · {item.published ? 'Published' : 'Hidden'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const next = !item.published;
                      await toggleGalleryItemPublished(item.id, next);
                      setGalleryItems((prev) =>
                        prev.map((g) => (g.id === item.id ? { ...g, published: next } : g))
                      );
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-surface-container text-[11px] font-semibold cursor-pointer"
                  >
                    {item.published ? (lang === 'ta' ? 'மறை' : 'Hide') : (lang === 'ta' ? 'காட்டு' : 'Show')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteGalleryItem(item.id);
                      setGalleryItems((prev) => prev.filter((g) => g.id !== item.id));
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg bg-error-container text-error text-[11px] font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive EN / Tamil Site Preview Modal */}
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
                  {t.previewHoursTitle} &amp; {t.previewOfferTitle}
                </h3>
                <p className="text-xs text-[#e6c770]">{form.studioName}</p>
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

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Studio Quick Info Card Preview */}
              <div className="bg-white border border-[#E6DEC8] rounded-xl p-4 space-y-2 text-xs">
                <p className="font-bold text-sm text-[#13221B]">{form.studioName}</p>
                <p className="text-[#4E5852]">
                  {previewLang === 'ta' ? form.taglineTa : form.taglineEn}
                </p>
                <div className="flex flex-wrap gap-3 pt-1 font-semibold text-[#062619] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-[#9E7828]" />
                    {form.phonePrimary}
                    {form.phoneSecondary ? ` · ${form.phoneSecondary}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5 text-[#167A4B]" />
                    WhatsApp +{form.whatsappNumber}
                  </span>
                </div>
                <p className="text-[#4E5852] tabular-nums">
                  Salon: {formatChairWindowLabel(form.salonOpenHour, form.salonCloseHour)} · Bridal:{' '}
                  {formatChairWindowLabel(form.bridalOpenHour, form.bridalCloseHour)}
                </p>
              </div>

              {/* Offer Banner Preview */}
              {previewOffer && previewOfferLocalized ? (
                <div className="bg-[#062619] text-white rounded-xl p-5 text-center space-y-2 border border-[#D4AF37]/40">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#E5C158] font-semibold">
                    {previewOfferLocalized.kicker}
                  </p>
                  <p className="font-editorial text-2xl font-medium">
                    {previewOfferLocalized.title}
                  </p>
                  <p className="font-editorial italic text-xl text-[#f7eccd]">
                    {previewOfferLocalized.highlight}
                  </p>
                  <p className="text-xs text-[#FDFBF7]/85">{previewOfferLocalized.subtitle}</p>
                  <span className="inline-block mt-1 px-4 py-2 rounded-sm bg-[#E5C158] text-[#062619] text-xs font-bold uppercase tracking-[0.14em]">
                    {previewOfferLocalized.cta}
                  </span>
                </div>
              ) : (
                <div className="rounded-xl bg-[#f7eccd]/70 border border-[#d6ad45] p-3 text-xs text-[#7d5f1c]">
                  Offer banner is currently hidden (`enabled: false`).
                </div>
              )}

              {/* Holidays Preview */}
              {form.holidays.length > 0 && (
                <div className="bg-white border border-[#E6DEC8] rounded-xl p-4 space-y-1.5 text-xs">
                  <p className="font-bold text-[#9E7828] uppercase tracking-[0.12em]">
                    {t.settingsHolidaysHeading}
                  </p>
                  {form.holidays.map((h) => (
                    <div key={`${h.date}_${h.chairScope}`} className="flex justify-between gap-2">
                      <span className="font-semibold text-[#13221B]">
                        {getLocalizedHolidayLabel(h, previewLang)}
                      </span>
                      <span className="text-[#4E5852] tabular-nums">
                        {formatPrettyDate(h.date, previewLang)} · {scopeLabel(h.chairScope)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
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

      {/* Confirmations */}
      <ConfirmActionModal
        open={Boolean(pendingDeleteHoliday)}
        title={t.deleteHolidayConfirmTitle}
        description={t.deleteHolidayConfirmBody}
        subjectSummary={
          pendingDeleteHoliday
            ? `${pendingDeleteHoliday.label} · ${formatPrettyDate(
                pendingDeleteHoliday.date,
                lang
              )}`
            : undefined
        }
        confirmLabel={t.deleteHolidayConfirmCta}
        cancelLabel={t.cancel}
        tone="danger"
        onConfirm={confirmDeleteHolidayFromDraft}
        onCancel={() => setPendingDeleteHoliday(null)}
      />

      <ConfirmActionModal
        open={pendingReset}
        title={t.resetSettingsConfirmTitle}
        description={t.resetSettingsConfirmBody}
        confirmLabel={t.resetSettingsConfirmCta}
        cancelLabel={t.cancel}
        tone="primary"
        onConfirm={confirmResetDraftDefaults}
        onCancel={() => setPendingReset(false)}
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
        title={t.publishSiteConfirmTitle}
        description={t.publishSiteConfirmBody}
        subjectSummary={`${form.studioName} · ${form.phonePrimary} · ${form.holidays.length} holidays`}
        confirmLabel={t.publishSiteConfirmCta}
        cancelLabel={t.cancel}
        tone="primary"
        busy={publishing}
        onConfirm={() => void confirmPublishSiteLive()}
        onCancel={() => {
          if (!publishing) setPendingPublish(false);
        }}
      />
    </div>
  );
};
