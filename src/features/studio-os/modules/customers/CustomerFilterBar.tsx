import React from 'react';
import { Search } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { AdminCard } from '../../components/ui';
import type { CustomerSegmentFilter } from './customerRules';
import { getCustomersCopy } from './customersI18n';

interface CustomerFilterBarProps {
  lang: PortalLanguage;
  searchInput: string;
  segment: CustomerSegmentFilter;
  onChangeSearch: (v: string) => void;
  onChangeSegment: (s: CustomerSegmentFilter) => void;
}

const SEGMENTS: CustomerSegmentFilter[] = [
  'all',
  'vip',
  'repeat',
  'new',
  'followup',
  'salon',
  'bridal',
];

export const CustomerFilterBar: React.FC<CustomerFilterBarProps> = ({
  lang,
  searchInput,
  segment,
  onChangeSearch,
  onChangeSegment,
}) => {
  const copy = getCustomersCopy(lang);

  return (
    <AdminCard className="p-3.5 sm:p-4 space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder={copy.searchPlaceholder}
          aria-label={copy.searchPlaceholder}
          className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-3 py-2 rounded-lg border border-[#E2E8E5] bg-[#F6F7F5] focus:bg-white text-sm text-[#172421] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Customer segments">
        {SEGMENTS.map((seg) => {
          const active = segment === seg;
          return (
            <button
              key={seg}
              type="button"
              onClick={() => onChangeSegment(seg)}
              aria-pressed={active}
              className={`min-h-[38px] sm:min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                  : 'bg-white border-[#E2E8E5] text-[#172421] hover:bg-[#F6F7F5]'
              }`}
            >
              {copy.segments[seg]}
            </button>
          );
        })}
      </div>
    </AdminCard>
  );
};
