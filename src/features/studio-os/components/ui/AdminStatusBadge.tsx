import React from 'react';

export type AdminStatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'gold';

interface AdminStatusBadgeProps {
  tone: AdminStatusTone;
  label: string;
  icon?: React.ReactNode;
}

const TONE_MAP: Record<AdminStatusTone, string> = {
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  warning: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  error: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
  info: 'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  gold: 'bg-[#FAF7F0] text-[#8A5A00] border-[#C9A96E]/60',
  neutral: 'bg-[#F6F7F5] text-[#64748B] border-[#E2E8E5]',
};

export const AdminStatusBadge: React.FC<AdminStatusBadgeProps> = ({ tone, label, icon }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold leading-none ${TONE_MAP[tone]}`}
  >
    {icon}
    <span>{label}</span>
  </span>
);
