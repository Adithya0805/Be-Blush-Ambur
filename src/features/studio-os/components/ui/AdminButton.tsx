import React from 'react';
import { Loader2 } from 'lucide-react';

export type AdminButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  loading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<AdminButtonVariant, string> = {
  primary: 'bg-[#0B3D2E] hover:bg-[#145A43] text-white border-[#0B3D2E]',
  secondary: 'bg-[#F6F7F5] hover:bg-[#E2E8E5] text-[#172421] border-[#E2E8E5]',
  outline: 'bg-white hover:bg-[#F6F7F5] text-[#172421] border-[#E2E8E5]',
  ghost: 'bg-transparent hover:bg-[#F6F7F5] text-[#172421] border-transparent',
  danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-[#DC2626]',
  gold: 'bg-[#C9A96E] hover:bg-[#B89557] text-[#062619] border-[#C9A96E]',
};

export const AdminButton: React.FC<AdminButtonProps> = ({
  variant = 'primary',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`studio-os-transition min-h-[44px] px-4 py-2 rounded-lg border text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D2E] focus-visible:ring-offset-1 ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
      {children}
    </button>
  );
};
