import { getChairLabel } from '../../../lib/bookingService';
import type { StudioSettingsRecord } from '../../../lib/studioSettings';
import type { PortalLanguage } from '../../../onboarding/types';

export interface StudioBrandConfig {
  productName: string;
  studioName: string;
  locationLabel: string;
  whatsappNumber: string;
  phoneDisplay: string;
  currencyCode: 'INR';
  currencySymbol: '₹';
  timezone: 'Asia/Kolkata';
  resources: {
    salonLabel: string;
    bridalLabel: string;
  };
}

export function buildStudioConfig(
  settings: StudioSettingsRecord,
  lang: PortalLanguage
): StudioBrandConfig {
  return {
    productName: 'Studio OS',
    studioName: settings.studioName || 'BE BLUSH',
    locationLabel: settings.addressLine || 'Ambur, Tamil Nadu',
    whatsappNumber: settings.whatsappNumber,
    phoneDisplay: settings.whatsappNumber,
    currencyCode: 'INR',
    currencySymbol: '₹',
    timezone: 'Asia/Kolkata',
    resources: {
      salonLabel: getChairLabel('salon', lang),
      bridalLabel: getChairLabel('bridal', lang),
    },
  };
}
