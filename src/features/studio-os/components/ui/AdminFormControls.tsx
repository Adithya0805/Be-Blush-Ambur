import React from 'react';
import { Search, X } from 'lucide-react';

interface AdminInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const AdminInput: React.FC<AdminInputProps> = ({
  label,
  error,
  hint,
  id,
  className = '',
  ...rest
}) => {
  const inputId = id || React.useId();
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#172421]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full min-h-[44px] px-3.5 py-2 rounded-lg border bg-white text-sm text-[#172421] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/20 focus:border-[#0B3D2E] disabled:bg-[#F6F7F5] disabled:text-[#64748B] ${
          error ? 'border-[#DC2626]' : 'border-[#E2E8E5]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p role="alert" className="text-xs text-[#DC2626] font-medium">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
};

interface AdminSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const AdminSelect: React.FC<AdminSelectProps> = ({
  label,
  error,
  id,
  children,
  className = '',
  ...rest
}) => {
  const selectId = id || React.useId();
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[#172421]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full min-h-[44px] px-3 py-2 rounded-lg border bg-white text-sm text-[#172421] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/20 focus:border-[#0B3D2E] ${
          error ? 'border-[#DC2626]' : 'border-[#E2E8E5]'
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && (
        <p role="alert" className="text-xs text-[#DC2626] font-medium">
          {error}
        </p>
      )}
    </div>
  );
};

interface AdminSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export const AdminSearchInput: React.FC<AdminSearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
}) => (
  <div className="relative w-full">
    <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-lg border border-[#E2E8E5] bg-white text-sm text-[#172421] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/20 focus:border-[#0B3D2E]"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#64748B] hover:text-[#172421] cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    )}
  </div>
);

export interface FilterPillOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface AdminFilterBarProps<T extends string> {
  options: FilterPillOption<T>[];
  value: T;
  onChange: (next: T) => void;
}

export function AdminFilterBar<T extends string>({
  options,
  value,
  onChange,
}: AdminFilterBarProps<T>) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`studio-os-transition min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E] ${
              active
                ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F6F7F5] text-[#64748B]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
