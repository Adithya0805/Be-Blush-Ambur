import React, { useState } from 'react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminButton, AdminDialog, AdminErrorState } from '../../components/ui';
import type { CustomerCrmRow } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerDeleteDialogProps {
  open: boolean;
  lang: PortalLanguage;
  customer: CustomerCrmRow | null;
  onClose: () => void;
  onConfirmDelete: (phoneKey: string) => Promise<void>;
}

export const CustomerDeleteDialog: React.FC<CustomerDeleteDialogProps> = ({
  open,
  lang,
  customer,
  onClose,
  onConfirmDelete,
}) => {
  const copy = getCustomersCopy(lang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!customer) {
    return (
      <AdminDialog open={false} title={copy.deleteDialog.title} onClose={onClose}>
        {null}
      </AdminDialog>
    );
  }

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirmDelete(customer.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete customer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      open={open}
      title={copy.deleteDialog.title}
      closeLabel={copy.form.close}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <AdminButton variant="outline" disabled={busy} onClick={onClose}>
            {copy.deleteDialog.cancel}
          </AdminButton>
          <AdminButton
            variant="danger"
            loading={busy}
            onClick={() => void handleConfirm()}
          >
            {copy.deleteDialog.confirm}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-[#172421] leading-relaxed">
          {copy.deleteDialog.body(customer.name, customer.phoneDisplay)}
        </p>
        {error && <AdminErrorState title={copy.deleteDialog.title} message={error} />}
      </div>
    </AdminDialog>
  );
};
