import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import PlatformSettings from '../../../../lib/db/models/PlatformSettings';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import { DEFAULT_PLATFORM_SETTINGS, getPlatformSettings } from '../../../../lib/db/platform-settings';

const PAYOUT_SCHEDULES = ['Weekly', 'Every 2 weeks', 'Monthly'];
const PAYOUT_MODES = ['manual', 'automatic'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SETTINGS_FIELDS = Object.keys(DEFAULT_PLATFORM_SETTINGS);

function publicSettings(settings) {
  return Object.fromEntries(SETTINGS_FIELDS.map((field) => [field, settings[field]]));
}

function validateSettings(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Settings must be sent as an object.' };
  }

  const platformName = typeof body.platformName === 'string' ? body.platformName.trim() : '';
  const supportEmail = typeof body.supportEmail === 'string' ? body.supportEmail.trim().toLowerCase() : '';
  const contactAddress = typeof body.contactAddress === 'string' ? body.contactAddress.trim() : '';
  const commission = typeof body.commission === 'number'
    ? body.commission
    : typeof body.commission === 'string' && body.commission.trim()
      ? Number(body.commission)
      : Number.NaN;

  if (!platformName || platformName.length > 100) return { error: 'Platform name is required and must be 100 characters or fewer.' };
  if (!EMAIL_PATTERN.test(supportEmail) || supportEmail.length > 254) return { error: 'Enter a valid support email address.' };
  if (contactAddress.length > 250) return { error: 'Contact address must be 250 characters or fewer.' };
  if (typeof body.sellerApproval !== 'boolean'
    || typeof body.productModeration !== 'boolean'
    || typeof body.buyerDownloads !== 'boolean') {
    return { error: 'Marketplace settings must be enabled or disabled.' };
  }
  if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
    return { error: 'Commission must be between 0 and 100 percent.' };
  }
  if (!PAYOUT_SCHEDULES.includes(body.payoutSchedule)) return { error: 'Choose a supported payout schedule.' };
  if (!PAYOUT_MODES.includes(body.payoutMode)) return { error: 'Choose manual or automatic seller payouts.' };
  if (typeof body.liveTransfersEnabled !== 'boolean' || typeof body.paymentAlertsEnabled !== 'boolean') {
    return { error: 'Payment safety settings must be enabled or disabled.' };
  }

  return {
    data: {
      platformName,
      supportEmail,
      contactAddress,
      sellerApproval: body.sellerApproval,
      productModeration: body.productModeration,
      buyerDownloads: body.buyerDownloads,
      commission,
      payoutSchedule: body.payoutSchedule,
      payoutMode: body.payoutMode,
      liveTransfersEnabled: body.liveTransfersEnabled,
      paymentAlertsEnabled: body.paymentAlertsEnabled,
    },
  };
}

async function requireAdministrator(request) {
  const user = await getCurrentUser(request);
  return hasRole(user, ['admin']) ? null : NextResponse.json(
    { error: 'Administrator access required.' },
    { status: user ? 403 : 401 },
  );
}

export async function GET(request) {
  try {
    await connectToDatabase();
    const denied = await requireAdministrator(request);
    if (denied) return denied;
    return NextResponse.json({ data: publicSettings(await getPlatformSettings()) });
  } catch (error) {
    console.error('Admin settings load failed:', error);
    return NextResponse.json({ error: 'Unable to load platform settings.' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await connectToDatabase();
    const denied = await requireAdministrator(request);
    if (denied) return denied;

    const validation = validateSettings(await request.json());
    if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

    const settings = await PlatformSettings.findOneAndUpdate(
      { _id: 'global' },
      { $set: validation.data },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    return NextResponse.json({ data: publicSettings(settings) });
  } catch (error) {
    console.error('Admin settings save failed:', error);
    return NextResponse.json({ error: 'Unable to save platform settings.' }, { status: 500 });
  }
}
