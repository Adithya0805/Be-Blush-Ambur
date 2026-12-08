import React, { useRef, useState } from 'react';
import { Upload, X, FileText, Image as ImageIcon, AlertCircle } from 'lucide-react';
import type { FieldAnswerState, PortalLanguage, SubmissionFileRecord } from './types';
import { UI_COPY } from './i18n';
import { validateAndBuildFileRecord } from './storageAndReport';

export const SectionCard: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-5 sm:p-6">
    <div className="mb-4 pb-3 border-b border-outline-variant/25">
      <h3 className="font-serif-display text-lg sm:text-xl font-semibold text-on-surface">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-on-surface-variant mt-1 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

interface TriStateTextFieldProps {
  id: string;
  label: string;
  helper?: string;
  value: string;
  onChange: (next: string) => void;
  status?: FieldAnswerState;
  onStatusChange?: (next: FieldAnswerState) => void;
  placeholder?: string;
  type?: 'text' | 'tel' | 'email' | 'url' | 'number' | 'time';
  multiline?: boolean;
  rows?: number;
  requiredHint?: boolean;
  lang: PortalLanguage;
}

export const TriStateTextField: React.FC<TriStateTextFieldProps> = ({
  id,
  label,
  helper,
  value,
  onChange,
  status = 'answered',
  onStatusChange,
  placeholder,
  type = 'text',
  multiline = false,
  rows = 3,
  requiredHint = false,
  lang,
}) => {
  const copy = UI_COPY[lang];
  const disabled = status !== 'answered';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-on-surface">
          {label}
          <span className="ml-2 text-[11px] font-normal text-on-surface-variant">
            {requiredHint ? `· ${copy.required}` : `· ${copy.optional}`}
          </span>
        </label>

        {onStatusChange && (
          <div className="inline-flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                onStatusChange(status === 'not_decided' ? 'answered' : 'not_decided')
              }
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                status === 'not_decided'
                  ? 'bg-tertiary-fixed text-tertiary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {copy.notDecided}
            </button>
            <span className="text-outline-variant" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() =>
                onStatusChange(status === 'not_applicable' ? 'answered' : 'not_applicable')
              }
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                status === 'not_applicable'
                  ? 'bg-surface-container-highest text-on-surface font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {copy.notApplicable}
            </button>
          </div>
        )}
      </div>

      {helper && <p className="text-xs text-on-surface-variant">{helper}</p>}

      {disabled ? (
        <div className="px-4 py-3 rounded-xl bg-surface-container-low border border-outline-variant/35 text-xs text-on-surface-variant flex items-center justify-between gap-2">
          <span>
            Marked as:{' '}
            <strong className="text-on-surface">
              {status === 'not_decided' ? copy.notDecided : copy.notApplicable}
            </strong>
          </span>
          {onStatusChange && (
            <button
              type="button"
              onClick={() => onStatusChange('answered')}
              className="text-primary font-semibold hover:underline cursor-pointer"
            >
              {copy.answered}
            </button>
          )}
        </div>
      ) : multiline ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant/55 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/55 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary/50 tabular-nums"
        />
      )}
    </div>
  );
};

interface ChoiceOption {
  value: string;
  label: string;
  hint?: string;
}

export const ChoiceGroup: React.FC<{
  label: string;
  helper?: string;
  value: string;
  options: ChoiceOption[];
  onChange: (value: string) => void;
  columns?: 2 | 3 | 4;
}> = ({ label, helper, value, options, onChange, columns = 3 }) => {
  const gridClass =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : columns === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div className="flex flex-col gap-2">
      <div>
        <span className="text-sm font-semibold text-on-surface block">{label}</span>
        {helper && <p className="text-xs text-on-surface-variant mt-0.5">{helper}</p>}
      </div>
      <div className={`grid ${gridClass} gap-2.5`}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary border-primary font-semibold'
                  : 'bg-surface-container-low/70 hover:bg-surface-container border-outline-variant/45 text-on-surface'
              }`}
            >
              <span className="text-xs sm:text-sm block leading-snug">{opt.label}</span>
              {opt.hint && (
                <span
                  className={`text-[11px] block mt-0.5 ${
                    active ? 'text-on-primary/80' : 'text-on-surface-variant'
                  }`}
                >
                  {opt.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const CheckboxCard: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  helper?: string;
}> = ({ label, checked, onChange, helper }) => (
  <label
    className={`min-h-[44px] p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
      checked
        ? 'bg-accent-gold-soft/60 border-primary/45'
        : 'bg-surface-container-low/60 border-outline-variant/35 hover:bg-surface-container-low'
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="mt-0.5 w-4 h-4 accent-primary shrink-0"
    />
    <span className="text-xs sm:text-sm text-on-surface leading-snug">
      <strong className="font-medium block">{label}</strong>
      {helper && <span className="text-xs text-on-surface-variant block mt-0.5">{helper}</span>}
    </span>
  </label>
);

export const FileUploadBox: React.FC<{
  sectionKey: string;
  bucketLabel: string;
  helper: string;
  accept?: string;
  files: SubmissionFileRecord[];
  onAddFile: (record: SubmissionFileRecord) => void;
  onRemoveFile: (fileId: string) => void;
}> = ({
  sectionKey,
  bucketLabel,
  helper,
  accept = '.jpg,.jpeg,.png,.webp,.pdf,.csv,.xlsx,.xls',
  files,
  onAddFile,
  onRemoveFile,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState('');

  const bucketFiles = files.filter(
    (f) => f.sectionKey === sectionKey && f.bucketLabel === bucketLabel
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');

    for (const file of Array.from(fileList)) {
      const res = await validateAndBuildFileRecord(file, sectionKey, bucketLabel);
      if (res.ok) {
        onAddFile(res.record);
      } else {
        setUploadError(res.error);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="p-4 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-on-surface">{bucketLabel}</p>
          <p className="text-xs text-on-surface-variant mt-0.5">{helper}</p>
        </div>

        <label className="min-h-[42px] px-4 py-2 rounded-full bg-surface-container-lowest border border-outline-variant/60 hover:border-primary text-xs font-semibold text-primary inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-4 h-4" />
          <span>Choose File</span>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={accept}
            onChange={(e) => handleFiles(e.target.files)}
            className="sr-only"
          />
        </label>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-3 p-2.5 rounded-lg bg-error-container text-error text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {bucketFiles.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-outline-variant/25 pt-3">
          {bucketFiles.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-3 bg-surface-container-lowest px-3 py-2 rounded-lg border border-outline-variant/30"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {file.previewDataUrl ? (
                  <img
                    src={file.previewDataUrl}
                    alt={file.fileName}
                    className="w-8 h-8 rounded object-cover shrink-0 border border-outline-variant/30"
                  />
                ) : file.mimeType.startsWith('image/') ? (
                  <ImageIcon className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-tertiary shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-on-surface truncate">{file.fileName}</p>
                  <p className="text-[11px] text-on-surface-variant tabular-nums">
                    {(file.sizeBytes / 1024).toFixed(0)} KB ·{' '}
                    {file.storageMode === 'supabase_private'
                      ? 'Private Cloud Storage'
                      : 'Saved in Demo Mode'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemoveFile(file.id)}
                aria-label={`Remove ${file.fileName}`}
                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
