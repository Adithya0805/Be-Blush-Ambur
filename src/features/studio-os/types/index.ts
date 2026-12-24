export type StudioModuleId =
  | 'overview'
  | 'appointments'
  | 'calendar'
  | 'visits'
  | 'waitlist'
  | 'customers'
  | 'services'
  | 'bridal'
  | 'finance'
  | 'content'
  | 'notifications'
  | 'settings'
  | 'security';

export type StudioNavGroupId = 'operations' | 'growth' | 'system';

export type DataFreshnessState =
  | 'connected'
  | 'refreshing'
  | 'cached'
  | 'disconnected'
  | 'error';

export interface StudioNotificationItem {
  id: string;
  kind: 'pending_hold' | 'expiring_hold' | 'waitlist' | 'sync_error';
  actionable: boolean;
  title: string;
  detail: string;
  timestampMs: number;
  bookingId?: string;
  moduleTarget?: StudioModuleId;
}
