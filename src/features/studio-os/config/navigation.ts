import type { StudioModuleId, StudioNavGroupId } from '../types';

export interface StudioNavItem {
  id: StudioModuleId;
  group: StudioNavGroupId;
  en: string;
  ta: string;
  status: 'live' | 'planned';
  mobilePrimary?: boolean;
}

export const STUDIO_NAV_GROUPS: Array<{ id: StudioNavGroupId; en: string; ta: string }> = [
  { id: 'operations', en: 'OPERATIONS', ta: 'செயல்பாடுகள்' },
  { id: 'growth', en: 'GROWTH & CATALOG', ta: 'வளர்ச்சி & பட்டியல்' },
  { id: 'system', en: 'WEBSITE & SYSTEM', ta: 'இணையம் & அமைப்பு' },
];

export const STUDIO_NAV_ITEMS: StudioNavItem[] = [
  { id: 'overview', group: 'operations', en: 'Overview', ta: 'மேலோட்டம்', status: 'live', mobilePrimary: true },
  { id: 'appointments', group: 'operations', en: 'Appointments', ta: 'முன்பதிவுகள்', status: 'live', mobilePrimary: true },
  { id: 'calendar', group: 'operations', en: 'Calendar', ta: 'நாட்காட்டி', status: 'live', mobilePrimary: true },
  { id: 'visits', group: 'operations', en: 'Visits', ta: 'வருகைகள்', status: 'live' },
  { id: 'waitlist', group: 'operations', en: 'Waitlist', ta: 'காத்திருப்பு', status: 'planned' },
  { id: 'customers', group: 'growth', en: 'Customers', ta: 'வாடிக்கையாளர்கள்', status: 'live', mobilePrimary: true },
  { id: 'services', group: 'growth', en: 'Services', ta: 'சேவைகள்', status: 'live' },
  { id: 'bridal', group: 'growth', en: 'Bridal Studio', ta: 'மணப்பெண் பிரிவு', status: 'planned' },
  { id: 'finance', group: 'growth', en: 'Finance & Reports', ta: 'நிதி & அறிக்கைகள்', status: 'live' },
  { id: 'content', group: 'system', en: 'Website Content', ta: 'இணைய உள்ளடக்கம்', status: 'planned' },
  { id: 'notifications', group: 'system', en: 'Notifications', ta: 'அறிவிப்புகள்', status: 'live' },
  { id: 'settings', group: 'system', en: 'Studio Settings', ta: 'ஸ்டுடியோ அமைப்புகள்', status: 'live' },
  { id: 'security', group: 'system', en: 'Security', ta: 'பாதுகாப்பு', status: 'planned' },
];
