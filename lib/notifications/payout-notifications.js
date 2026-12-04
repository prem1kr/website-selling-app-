import { notifyAdmins, notifyUsers } from './create-notification';

const PAYOUT_MESSAGES = {
  requested: {
    title: 'Payout request received',
    message: 'Your payout request is awaiting administrator review.',
  },
  processing: {
    title: 'Payout processing',
    message: 'Your seller payout is being submitted to Razorpay.',
  },
  pending: {
    title: 'Payout submitted',
    message: 'Your seller transfer was submitted and is awaiting Razorpay confirmation.',
  },
  processed: {
    title: 'Payout completed',
    message: 'Razorpay confirmed your seller payout.',
  },
  failed: {
    title: 'Payout unsuccessful',
    message: 'Your seller payout failed. An administrator will review it before retry.',
  },
  needs_review: {
    title: 'Payout needs review',
    message: 'Your seller payout needs administrator review before any retry.',
  },
  reversed: {
    title: 'Payout reversed',
    message: 'Razorpay reported that your seller transfer was reversed.',
  },
  partially_reversed: {
    title: 'Payout partially reversed',
    message: 'Razorpay reported that part of your seller transfer was reversed.',
  },
};

export async function notifyPayoutStatus(payout, status = payout.status, transferId = payout.razorpayTransferId || '') {
  const detail = PAYOUT_MESSAGES[status];
  if (!detail) return;

  const payoutId = String(payout._id);
  const dedupeKey = `payout-status:${payoutId}:${status}:${transferId || 'unconfirmed'}`;
  await Promise.all([
    notifyUsers([payout.sellerId], {
      type: 'payout_update',
      ...detail,
      href: '/seller/payouts',
      dedupeKey,
    }),
    ['failed', 'needs_review', 'reversed', 'partially_reversed'].includes(status)
      ? notifyAdmins({
        type: 'payout_update',
        title: `Seller payout ${status.replaceAll('_', ' ')}`,
        message: `${payout.productTitle} requires payment review.`,
        href: '/admin/payments',
        dedupeKey,
      })
      : Promise.resolve(),
  ]);
}
