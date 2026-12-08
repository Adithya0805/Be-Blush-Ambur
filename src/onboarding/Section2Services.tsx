import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Copy,
  Trash2,
  Edit3,
  CheckCircle2,
  Download,
  FolderPlus,
  Power,
  X,
} from 'lucide-react';
import type {
  OnboardingServiceItem,
  PortalLanguage,
  PriceType,
  RequirementsSubmission,
  ServicesSectionData,
  SubmissionFileRecord,
} from './types';
import { ChoiceGroup, FileUploadBox, SectionCard } from './FormControls';
import { downloadServicesCsv } from './storageAndReport';

interface Section2ServicesProps {
  lang: PortalLanguage;
  submission: RequirementsSubmission;
  data: ServicesSectionData;
  files: SubmissionFileRecord[];
  onChange: (next: ServicesSectionData) => void;
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}

const PRICE_TYPE_OPTIONS: Array<{ value: PriceType; label: string }> = [
  { value: 'fixed', label: 'Fixed price' },
  { value: 'starting_from', label: 'Starting from (minimum)' },
  { value: 'depends_on_consultation', label: 'Depends on consultation' },
  { value: 'depends_on_hair_length', label: 'Depends on hair length' },
];

function createBlankService(defaultCategory: string): OnboardingServiceItem {
  return {
    id: `svc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nameEn: '',
    nameTa: '',
    mainCategory: defaultCategory,
    subcategory: '',
    descriptionEn: '',
    descriptionTa: '',
    basePriceInr: '',
    priceType: 'fixed',
    minimumPriceInr: '',
    finalPriceAfterConsultation: false,
    estimatedDurationMin: '',
    bufferTimeMin: '',
    requiredSkills: '',
    availableStaff: '',
    genderAgeRestrictions: '',
    advancePaymentRequired: 'not_decided',
    active: true,
    imageFileName: '',
    verificationStatus: 'new_by_owner',
  };
}

export const Section2Services: React.FC<Section2ServicesProps> = ({
  lang,
  submission,
  data,
  files,
  onChange,
  onAddFile,
  onRemoveFile,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [verifyFilter, setVerifyFilter] = useState<'all' | 'unverified' | 'confirmed' | 'inactive'>('all');
  const [editingItem, setEditingItem] = useState<OnboardingServiceItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSubParent, setNewSubParent] = useState(data.categories[0] || 'Makeup & Draping');
  const [newSubName, setNewSubName] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.mainCategory !== categoryFilter) return false;
      if (verifyFilter === 'unverified' && item.verificationStatus !== 'unverified_prototype') return false;
      if (verifyFilter === 'confirmed' && item.verificationStatus === 'unverified_prototype') return false;
      if (verifyFilter === 'inactive' && item.active) return false;
      if (!q) return true;
      return `${item.nameEn} ${item.nameTa} ${item.mainCategory} ${item.subcategory} ${item.basePriceInr}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.items, search, categoryFilter, verifyFilter]);

  const unverifiedCount = useMemo(
    () => data.items.filter((i) => i.active && i.verificationStatus === 'unverified_prototype').length,
    [data.items]
  );

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.nameEn.trim()) return;

    const updatedItem: OnboardingServiceItem = {
      ...editingItem,
      nameEn: editingItem.nameEn.trim(),
      verificationStatus:
        editingItem.verificationStatus === 'unverified_prototype'
          ? 'confirmed'
          : editingItem.verificationStatus,
    };

    const nextItems = isNewItem
      ? [updatedItem, ...data.items]
      : data.items.map((item) => (item.id === updatedItem.id ? updatedItem : item));

    const nextCats = data.categories.includes(updatedItem.mainCategory)
      ? data.categories
      : [...data.categories, updatedItem.mainCategory];

    const existingSubs = data.subcategoriesByCategory[updatedItem.mainCategory] || [];
    const nextSubs =
      updatedItem.subcategory && !existingSubs.includes(updatedItem.subcategory)
        ? {
            ...data.subcategoriesByCategory,
            [updatedItem.mainCategory]: [...existingSubs, updatedItem.subcategory],
          }
        : data.subcategoriesByCategory;

    onChange({
      ...data,
      categories: nextCats,
      subcategoriesByCategory: nextSubs,
      items: nextItems,
    });
    setEditingItem(null);
    setIsNewItem(false);
  };

  const handleDuplicate = (item: OnboardingServiceItem) => {
    const copy: OnboardingServiceItem = {
      ...item,
      id: `svc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nameEn: `${item.nameEn} (Copy)`,
      verificationStatus: 'new_by_owner',
    };
    onChange({ ...data, items: [copy, ...data.items] });
  };

  const handleToggleActive = (id: string) => {
    onChange({
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      ),
    });
  };

  const handleConfirmSingle = (id: string) => {
    onChange({
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, verificationStatus: 'confirmed' } : item
      ),
    });
  };

  const handleDelete = (id: string) => {
    onChange({
      ...data,
      items: data.items.filter((item) => item.id !== id),
    });
  };

  const handleAddCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean || data.categories.includes(clean)) return;
    onChange({
      ...data,
      categories: [...data.categories, clean],
      subcategoriesByCategory: {
        ...data.subcategoriesByCategory,
        [clean]: [],
      },
    });
    setNewCategoryName('');
  };

  const handleAddSubcategory = () => {
    const clean = newSubName.trim();
    if (!clean) return;
    const prev = data.subcategoriesByCategory[newSubParent] || [];
    if (prev.includes(clean)) return;
    onChange({
      ...data,
      subcategoriesByCategory: {
        ...data.subcategoriesByCategory,
        [newSubParent]: [...prev, clean],
      },
    });
    setNewSubName('');
  };

  const handleConfirmAllInCurrentView = () => {
    const visibleIds = new Set(filteredItems.map((i) => i.id));
    onChange({
      ...data,
      items: data.items.map((item) =>
        visibleIds.has(item.id) && item.verificationStatus === 'unverified_prototype'
          ? { ...item, verificationStatus: 'confirmed' }
          : item
      ),
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Prototype Rate Card Verification Questions */}
      <SectionCard
        title={
          lang === 'ta'
            ? 'பரிந்துரைக்கப்பட்ட 115 சேவைகள் சரிபார்ப்பு'
            : 'Verify Our 115 Prototype Services & Waxing Options'
        }
        description="We pre-loaded the 8 categories and 115 services from your draft rate card as editable suggestions. Please confirm whether they are accurate and update any changed rates or missing items."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ChoiceGroup
            label="1. Is the existing 115-service list accurate?"
            value={data.prototypeListAccurate}
            onChange={(v) =>
              onChange({
                ...data,
                prototypeListAccurate: v as ServicesSectionData['prototypeListAccurate'],
              })
            }
            options={[
              { value: 'yes', label: 'Yes, all services are right' },
              { value: 'needs_changes', label: 'Needs edits / additions' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />

          <ChoiceGroup
            label="2. Are all listed prices current?"
            value={data.pricesCurrent}
            onChange={(v) =>
              onChange({
                ...data,
                pricesCurrent: v as ServicesSectionData['pricesCurrent'],
              })
            }
            options={[
              { value: 'yes', label: 'Yes, prices are current' },
              { value: 'some_changed', label: 'Some prices changed' },
              { value: 'not_decided', label: 'Not decided yet' },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="missingServicesNotes"
            className="text-sm font-semibold text-on-surface block mb-1"
          >
            Are any salon services missing from this list?
          </label>
          <textarea
            id="missingServicesNotes"
            rows={2}
            value={data.missingServicesNotes}
            onChange={(e) => onChange({ ...data, missingServicesNotes: e.target.value })}
            placeholder="List any extra services you offer (or add them directly using the + Add Service button below)..."
            className="w-full px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/55 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {/* Waxing Specific Confirmation */}
        <div className="pt-3 border-t border-outline-variant/25 space-y-4">
          <p className="text-sm font-semibold text-on-surface">
            Waxing Options Offered at BE BLUSH
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ChoiceGroup
              label="Hot Wax"
              columns={3}
              value={data.waxingOptionsOffered.hotWax}
              onChange={(v) =>
                onChange({
                  ...data,
                  waxingOptionsOffered: {
                    ...data.waxingOptionsOffered,
                    hotWax: v as 'yes' | 'no' | 'not_decided',
                  },
                })
              }
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
                { value: 'not_decided', label: 'Pending' },
              ]}
            />
            <ChoiceGroup
              label="Flavour Wax"
              columns={3}
              value={data.waxingOptionsOffered.flavourWax}
              onChange={(v) =>
                onChange({
                  ...data,
                  waxingOptionsOffered: {
                    ...data.waxingOptionsOffered,
                    flavourWax: v as 'yes' | 'no' | 'not_decided',
                  },
                })
              }
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
                { value: 'not_decided', label: 'Pending' },
              ]}
            />
            <ChoiceGroup
              label="Roll-On Wax"
              columns={3}
              value={data.waxingOptionsOffered.rollOnWax}
              onChange={(v) =>
                onChange({
                  ...data,
                  waxingOptionsOffered: {
                    ...data.waxingOptionsOffered,
                    rollOnWax: v as 'yes' | 'no' | 'not_decided',
                  },
                })
              }
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
                { value: 'not_decided', label: 'Pending' },
              ]}
            />
          </div>
          <input
            type="text"
            value={data.waxingOptionsOffered.notes}
            onChange={(e) =>
              onChange({
                ...data,
                waxingOptionsOffered: { ...data.waxingOptionsOffered, notes: e.target.value },
              })
            }
            placeholder="Any brand preference or extra waxing notes (e.g. Rica, Chocolate, Honey)..."
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-surface-container-lowest border border-outline-variant/55 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </SectionCard>

      {/* 2. Upload Existing Price List & Manage Categories */}
      <SectionCard
        title="Upload Existing Price List or Add Categories"
        description="Have a printed menu card photo, PDF, or Excel file? Upload it here and add any extra categories or subcategories."
      >
        <FileUploadBox
          sectionKey="services"
          bucketLabel="Existing Salon Price List"
          helper="Upload JPG, PNG, PDF, CSV, or Excel file (max 5 MB per file)."
          files={files}
          onAddFile={onAddFile}
          onRemoveFile={onRemoveFile}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-surface-container-low/65 border border-outline-variant/35 space-y-2.5">
            <span className="text-xs font-semibold text-on-surface block">
              Add a New Main Category
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. Mehendi & Pre-Bridal"
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="min-h-[40px] px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low/65 border border-outline-variant/35 space-y-2.5">
            <span className="text-xs font-semibold text-on-surface block">
              Add a Subcategory
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={newSubParent}
                onChange={(e) => setNewSubParent(e.target.value)}
                aria-label="Choose parent category"
                className="min-h-[40px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-xs text-on-surface"
              >
                {data.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="Subcategory name"
                className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/55 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSubcategory}
                className="min-h-[40px] px-4 rounded-lg bg-secondary text-on-secondary text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 3. Dynamic Service Catalogue Editor */}
      <SectionCard
        title={`Complete Service Catalogue (${data.items.length} Services)`}
        description="Edit any service to add its Tamil name, duration in minutes, buffer time, or updated price. Confirm each item once checked."
      >
        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsNewItem(true);
                setEditingItem(
                  createBlankService(categoryFilter === 'ALL' ? data.categories[0] : categoryFilter)
                );
              }}
              className="min-h-[42px] px-5 py-2 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Service</span>
            </button>

            <button
              type="button"
              onClick={() => downloadServicesCsv(submission)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant/50 text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-primary" />
              <span>Download Catalogue (CSV)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-tertiary font-semibold">
              {unverifiedCount} awaiting confirmation
            </span>
            {filteredItems.some((i) => i.verificationStatus === 'unverified_prototype') && (
              <button
                type="button"
                onClick={handleConfirmAllInCurrentView}
                className="text-secondary font-semibold hover:underline cursor-pointer"
              >
                Confirm visible ({filteredItems.filter((i) => i.verificationStatus === 'unverified_prototype').length})
              </button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service name (English or Tamil)..."
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-surface-container-low/70 border border-outline-variant/50 text-sm"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-surface-container-low/70 border border-outline-variant/50 text-sm"
            >
              <option value="ALL">All Categories ({data.items.length})</option>
              {data.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat} ({data.items.filter((i) => i.mainCategory === cat).length})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={verifyFilter}
              onChange={(e) =>
                setVerifyFilter(e.target.value as 'all' | 'unverified' | 'confirmed' | 'inactive')
              }
              aria-label="Filter by confirmation state"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-surface-container-low/70 border border-outline-variant/50 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="unverified">Awaiting Confirmation</option>
              <option value="confirmed">Confirmed / Added</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Service Rows List */}
        <div className="border border-outline-variant/35 rounded-xl overflow-hidden divide-y divide-outline-variant/25 max-h-[540px] overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-on-surface-variant">
              No services match your current search or filter.
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !item.active ? 'bg-surface-container-low/75 opacity-65' : 'bg-surface-container-lowest'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-semibold text-on-surface">{item.nameEn}</span>
                    {item.nameTa && (
                      <span className="text-xs text-on-surface-variant">({item.nameTa})</span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                    {item.mainCategory}
                    {item.subcategory ? ` · ${item.subcategory}` : ''}
                    {' · '}
                    <strong className="text-primary">
                      {item.basePriceInr ? `₹${item.basePriceInr}` : 'Price pending'}
                    </strong>
                    {' · '}
                    {item.estimatedDurationMin ? `${item.estimatedDurationMin} min` : 'Duration pending'}
                    {' · '}
                    <span
                      className={
                        item.verificationStatus === 'unverified_prototype'
                          ? 'text-tertiary font-medium'
                          : 'text-secondary font-medium'
                      }
                    >
                      {item.verificationStatus === 'unverified_prototype'
                        ? 'Unverified suggestion'
                        : item.verificationStatus === 'new_by_owner'
                        ? 'Added by owner'
                        : 'Confirmed'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {item.verificationStatus === 'unverified_prototype' && (
                    <button
                      type="button"
                      onClick={() => handleConfirmSingle(item.id)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-secondary-container/70 hover:bg-secondary-container text-on-secondary-fixed text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-secondary" />
                      <span>Confirm</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewItem(false);
                      setEditingItem(item);
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-primary" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(item)}
                    aria-label={`Duplicate ${item.nameEn}`}
                    title="Duplicate service"
                    className="w-9 h-9 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item.id)}
                    aria-label={item.active ? `Deactivate ${item.nameEn}` : `Activate ${item.nameEn}`}
                    title={item.active ? 'Deactivate' : 'Activate'}
                    className="w-9 h-9 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Delete ${item.nameEn}`}
                    title="Delete service"
                    className="w-9 h-9 rounded-lg bg-surface-container-low hover:bg-error-container text-error flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </SectionCard>

      {/* Edit / Add Service Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={isNewItem ? 'Add new service' : 'Edit service details'}
        >
          <form
            onSubmit={handleSaveEditor}
            className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl border border-outline-variant/50 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="font-serif-display text-xl font-semibold text-on-surface">
                {isNewItem ? 'Add New Salon Service' : `Edit Service: ${editingItem.nameEn}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close editor"
                className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Service Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.nameEn}
                  onChange={(e) => setEditingItem({ ...editingItem, nameEn: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Service Name (Tamil / தமிழ்)
                </label>
                <input
                  type="text"
                  value={editingItem.nameTa}
                  onChange={(e) => setEditingItem({ ...editingItem, nameTa: e.target.value })}
                  placeholder="தமிழில் சேவை பெயர்"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Main Category
                </label>
                <select
                  value={editingItem.mainCategory}
                  onChange={(e) => setEditingItem({ ...editingItem, mainCategory: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                >
                  {data.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Subcategory
                </label>
                <input
                  type="text"
                  value={editingItem.subcategory}
                  onChange={(e) => setEditingItem({ ...editingItem, subcategory: e.target.value })}
                  placeholder="e.g. Haircuts & Styling, Hot Wax"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Base Price (INR ₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.basePriceInr}
                  onChange={(e) => setEditingItem({ ...editingItem, basePriceInr: e.target.value })}
                  placeholder="Leave blank if undecided"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Price Type
                </label>
                <select
                  value={editingItem.priceType}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, priceType: e.target.value as PriceType })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                >
                  {PRICE_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Minimum Price (INR ₹, if applicable)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.minimumPriceInr}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, minimumPriceInr: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>
              <div className="flex items-center pt-5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.finalPriceAfterConsultation}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        finalPriceAfterConsultation: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-primary"
                  />
                  <span>Final price confirmed after in-salon consultation</span>
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Estimated Duration (Minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  value={editingItem.estimatedDurationMin}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, estimatedDurationMin: e.target.value })
                  }
                  placeholder="e.g. 45"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Buffer / Cleanup Time (Minutes)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.bufferTimeMin}
                  onChange={(e) => setEditingItem({ ...editingItem, bufferTimeMin: e.target.value })}
                  placeholder="e.g. 10"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Required Staff Skills
                </label>
                <input
                  type="text"
                  value={editingItem.requiredSkills}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, requiredSkills: e.target.value })
                  }
                  placeholder="e.g. Senior Bridal Artist, Skin Therapist"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Available Staff Names
                </label>
                <input
                  type="text"
                  value={editingItem.availableStaff}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, availableStaff: e.target.value })
                  }
                  placeholder="Who currently performs this service?"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Age / Eligibility Notes (Optional)
                </label>
                <input
                  type="text"
                  value={editingItem.genderAgeRestrictions}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, genderAgeRestrictions: e.target.value })
                  }
                  placeholder="e.g. Ladies only, Kids up to 5 years"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Advance Payment Required?
                </label>
                <select
                  value={editingItem.advancePaymentRequired}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      advancePaymentRequired: e.target.value as 'no' | 'yes' | 'not_decided',
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                >
                  <option value="not_decided">Not decided yet</option>
                  <option value="no">No advance needed</option>
                  <option value="yes">Yes, advance deposit required</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  value={editingItem.descriptionEn}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, descriptionEn: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface block mb-1">
                  Description (Tamil / தமிழ்)
                </label>
                <textarea
                  rows={2}
                  value={editingItem.descriptionTa}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, descriptionTa: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-outline-variant/60 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-variant/30">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.active}
                  onChange={(e) => setEditingItem({ ...editingItem, active: e.target.checked })}
                  className="w-4 h-4 accent-primary"
                />
                <span>Service is currently active</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-6 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold cursor-pointer"
                >
                  Save &amp; Mark Confirmed
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
