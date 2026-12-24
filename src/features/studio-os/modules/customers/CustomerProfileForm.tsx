import React, { useEffect, useState } from 'react';
import type { ChairId } from '../../../../lib/bookingService';
import { CustomerProfileRecord, DuplicateCustomerError } from '../../../../lib/customerService';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog, AdminErrorState } from '../../components/ui';
import type { CustomerCrmRow } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerProfileFormProps {
  open: boolean;
  mode: 'create' | 'edit';
  lang: PortalLanguage;
  initialCustomer: CustomerCrmRow | null;
  onClose: () => void;
  onCreate: (input: Partial<CustomerProfileRecord>) => Promise<CustomerProfileRecord>;
  onUpdate: (
    phoneKey: string,
    input: Partial<CustomerProfileRecord>
  ) => Promise<CustomerProfileRecord>;
  onOpenExisting: (phoneDigits: string) => void;
}

export const CustomerProfileForm: React.FC<CustomerProfileFormProps> = ({
  open,
  mode,
  lang,
  initialCustomer,
  onClose,
  onCreate,
  onUpdate,
  onOpenExisting,
}) => {
  const copy = getCustomersCopy(lang);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredChair, setPreferredChair] = useState<ChairId>('salon');
  const [vip, setVip] = useState(false);
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [duplicateProfile, setDuplicateProfile] = useState<CustomerProfileRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setDuplicateProfile(null);
    if (mode === 'edit' && initialCustomer) {
      setName(initialCustomer.name);
      setPhone(initialCustomer.phoneDigits.slice(-10));
      setPreferredChair(initialCustomer.preferredChair);
      setVip(initialCustomer.vip);
      setTagsText(initialCustomer.tags.join(', '));
      setNotes(initialCustomer.notes);
    } else {
      setName('');
      setPhone('');
      setPreferredChair('salon');
      setVip(false);
      setTagsText('');
      setNotes('');
    }
  }, [open, mode, initialCustomer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setDuplicateProfile(null);

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (mode === 'create') {
        const digits = phone.replace(/\D/g, '').slice(-10);
        await onCreate({
          id: digits,
          phoneDigits: digits,
          phoneDisplay: digits,
          name: name.trim(),
          preferredChair,
          vip,
          tags,
          notes: notes.trim(),
        });
      } else if (initialCustomer) {
        await onUpdate(initialCustomer.id, {
          name: name.trim(),
          preferredChair,
          vip,
          tags,
          notes: notes.trim(),
        });
      }
      onClose();
    } catch (err) {
      if (err instanceof DuplicateCustomerError) {
        setDuplicateProfile(err.existingProfile);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to save customer.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      open={open}
      title={mode === 'create' ? copy.form.createTitle : copy.form.editTitle}
      closeLabel={copy.form.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <AdminButton variant="outline" disabled={busy} onClick={onClose}>
            {copy.form.cancel}
          </AdminButton>
          <AdminButton
            type="submit"
            form="studio-customer-profile-form"
            variant="primary"
            loading={busy}
          >
            {mode === 'create' ? copy.form.saveCreate : copy.form.saveEdit}
          </AdminButton>
        </div>
      }
    >
      <form id="studio-customer-profile-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#172421]">{copy.form.nameLabel}</span>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#172421]">{copy.form.phoneLabel}</span>
          <input
            type="tel"
            required
            disabled={mode === 'edit'}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9000011111"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white disabled:bg-[#F6F7F5] text-sm text-[#172421]"
          />
          {mode === 'edit' && (
            <span className="block text-[11px] text-[#64748B]">
              {copy.form.phoneImmutableHint}
            </span>
          )}
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#172421]">{copy.form.chairLabel}</span>
            <select
              value={preferredChair}
              onChange={(e) => setPreferredChair(e.target.value as ChairId)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421]"
            >
              <option value="salon">{lang === 'ta' ? 'சலூன் இருக்கை' : 'Salon Chair'}</option>
              <option value="bridal">{lang === 'ta' ? 'மணப்பெண் அறை' : 'Bridal Suite'}</option>
            </select>
          </label>

          <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={vip}
              onChange={(e) => setVip(e.target.checked)}
              className="w-4 h-4 accent-[#0B3D2E]"
            />
            <span className="text-xs font-semibold text-[#172421]">{copy.form.vipLabel}</span>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#172421]">{copy.form.tagsLabel}</span>
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Bridal, Sensitive Skin"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421]"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#172421]">{copy.form.notesLabel}</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421]"
          />
        </label>

        {duplicateProfile && (
          <div className="p-3.5 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] space-y-2">
            <p className="text-xs font-bold text-[#92400E]">{copy.form.duplicateTitle}</p>
            <p className="text-xs text-[#92400E]">
              {copy.form.duplicateBody} ({duplicateProfile.name} · {duplicateProfile.phoneDisplay})
            </p>
            <AdminButton
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                onOpenExisting(duplicateProfile.phoneDigits);
              }}
            >
              {copy.form.openExisting}
            </AdminButton>
          </div>
        )}

        {error && <AdminErrorState title={copy.form.createTitle} message={error} />}
      </form>
    </AdminDialog>
  );
};
