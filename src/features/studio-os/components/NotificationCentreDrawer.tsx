import React from 'react';
import { AlertTriangle, Bell, BellPlus, Clock, RefreshCw } from 'lucide-react';
import type { PortalLanguage } from '../../../onboarding/types';
import { getStudioOsCopy } from '../i18n/studioOsI18n';
import type { StudioModuleId, StudioNotificationItem } from '../types';
import { AdminButton, AdminDrawer, AdminEmptyState, AdminStatusBadge } from './ui';

interface NotificationCentreDrawerProps {
  open: boolean;
  lang: PortalLanguage;
  notifications: StudioNotificationItem[];
  onClose: () => void;
  onNavigateModule: (moduleId: StudioModuleId, bookingId?: string) => void;
  onRefresh: () => void;
}

export const NotificationCentreDrawer: React.FC<NotificationCentreDrawerProps> = ({
  open,
  lang,
  notifications,
  onClose,
  onNavigateModule,
  onRefresh,
}) => {
  const copy = getStudioOsCopy(lang);

  return (
    <AdminDrawer
      open={open}
      title={copy.notifications}
      subtitle={
        notifications.length > 0
          ? `${notifications.length} ${copy.actionRequired.toLowerCase()}`
          : undefined
      }
      closeLabel={copy.closePanel}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <AdminButton
            variant="outline"
            onClick={onRefresh}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            {copy.refresh}
          </AdminButton>
          <AdminButton variant="primary" onClick={onClose}>
            {copy.close}
          </AdminButton>
        </div>
      }
    >
      {notifications.length === 0 ? (
        <AdminEmptyState
          title={copy.noPendingAlerts}
          description={copy.noPendingAlertsHint}
          icon={<Bell className="w-5 h-5" />}
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => {
            const isError = item.kind === 'sync_error';
            const isExpiring = item.kind === 'expiring_hold';
            const isWaitlist = item.kind === 'waitlist';

            return (
              <div
                key={item.id}
                className="studio-os-card p-3.5 space-y-2 border border-[#E2E8E5]"
              >
                <div className="flex items-center justify-between gap-2">
                  <AdminStatusBadge
                    tone={isError ? 'error' : isExpiring ? 'warning' : isWaitlist ? 'info' : 'gold'}
                    label={item.actionable ? copy.actionRequired : copy.informational}
                    icon={
                      isError ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : isWaitlist ? (
                        <BellPlus className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )
                    }
                  />
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {new Date(item.timestampMs).toLocaleTimeString(
                      lang === 'ta' ? 'ta-IN' : 'en-IN',
                      { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }
                    )}
                  </span>
                </div>

                <p className="text-sm font-semibold text-[#172421] break-words">{item.title}</p>
                <p className="text-xs text-[#64748B] break-words leading-relaxed">{item.detail}</p>

                {item.moduleTarget && (
                  <div className="pt-1">
                    <AdminButton
                      variant="secondary"
                      className="min-h-[38px] px-3 py-1.5 text-xs"
                      onClick={() => {
                        onNavigateModule(item.moduleTarget!, item.bookingId);
                        onClose();
                      }}
                    >
                      {copy.reviewInToday}
                    </AdminButton>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminDrawer>
  );
};
