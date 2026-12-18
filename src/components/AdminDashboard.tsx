import React from 'react';
import type { PortalLanguage } from '../onboarding/types';
import { StudioOsApp } from '../features/studio-os/StudioOsApp';

interface AdminDashboardProps {
  lang?: PortalLanguage;
  onChangeLang?: (lang: PortalLanguage) => void;
  onBackHome?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  return <StudioOsApp {...props} />;
};
