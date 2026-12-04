import PlatformSettings from './models/PlatformSettings.js';

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'codeVALT Marketplace',
  supportEmail: 'support@vendo.com',
  contactAddress: 'hello@vendo.com',
  sellerApproval: true,
  productModeration: true,
  buyerDownloads: true,
  commission: 20,
  payoutSchedule: 'Weekly',
  payoutMode: 'manual',
  liveTransfersEnabled: false,
  paymentAlertsEnabled: true,
};

export async function getPlatformSettings() {
  const savedSettings = await PlatformSettings.findById('global').lean();
  return { ...DEFAULT_PLATFORM_SETTINGS, ...(savedSettings || {}) };
}
