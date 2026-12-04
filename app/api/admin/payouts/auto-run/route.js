import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../../lib/db/mongoose';
import { hasValidCronAuthorization } from '../../../../../lib/auth/cron';
import Order from '../../../../../lib/db/models/Order';
import Payout from '../../../../../lib/db/models/Payout';
import User from '../../../../../lib/db/models/User';
import { getPlatformSettings } from '../../../../../lib/db/platform-settings';
import { getRazorpayMode } from '../../../../../lib/razorpay';
import { hasVerifiedPayoutAccount } from '../../../../../lib/payouts';

async function createAutomaticPayout(orderId, now) {
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      status: 'paid',
      payoutMode: 'automatic',
      payoutStatus: 'available',
      payoutAvailableAt: { $lte: now },
      $or: [{ payoutId: null }, { payoutId: { $exists: false } }],
      $and: [
        { $or: [{ refundLockId: '' }, { refundLockId: { $exists: false } }] },
        { $or: [{ refundedAmountPaise: 0 }, { refundedAmountPaise: { $exists: false } }] },
        { $or: [{ refundStatus: { $in: ['none', 'failed'] } }, { refundStatus: { $exists: false } }] },
      ],
    },
    { $set: { payoutStatus: 'requested' } },
    { new: true },
  );
  if (!order) return null;

  let payout;
  try {
    payout = await Payout.create({
      sellerId: order.sellerId,
      orderId: order._id,
      productTitle: order.productTitle,
      grossAmount: order.amount,
      commissionRate: order.commissionRate,
      commissionAmount: order.commissionAmount,
      estimatedAmount: order.sellerShareBeforeFees,
      currency: order.currency,
      source: 'automatic',
    });
    const linked = await Order.updateOne(
      { _id: order._id, payoutStatus: 'requested', $or: [{ payoutId: null }, { payoutId: { $exists: false } }] },
      { $set: { payoutId: payout._id } },
    );
    if (!linked.modifiedCount) throw new Error('The sale could not be linked to its automatic payout.');
    return payout;
  } catch (error) {
    if (payout) await Payout.deleteOne({ _id: payout._id, status: 'requested' });
    await Order.updateOne(
      { _id: order._id, payoutStatus: 'requested' },
      { $set: { payoutStatus: 'available', payoutId: null } },
    );
    throw error;
  }
}

export async function POST(request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured.' }, { status: 503 });
  }
  if (!hasValidCronAuthorization(request)) {
    return NextResponse.json({ error: 'Valid cron authorization is required.' }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const settings = await getPlatformSettings();
    if (settings.payoutMode !== 'automatic') {
      return NextResponse.json({ data: { skipped: true, reason: 'Automatic payouts are disabled.' } });
    }

    const mode = getRazorpayMode();
    if (mode === 'unknown') return NextResponse.json({ error: 'Razorpay API key mode is not recognized.' }, { status: 503 });
    if (mode === 'live' && !settings.liveTransfersEnabled) {
      return NextResponse.json({ error: 'Live Route transfers are disabled in Admin Settings.' }, { status: 503 });
    }

    const now = new Date();
    const dueOrders = await Order.find({
      status: 'paid',
      currency: 'INR',
      payoutMode: 'automatic',
      payoutStatus: 'available',
      payoutAvailableAt: { $lte: now },
      $or: [{ payoutId: null }, { payoutId: { $exists: false } }],
      $and: [
        { $or: [{ refundLockId: '' }, { refundLockId: { $exists: false } }] },
        { $or: [{ refundedAmountPaise: 0 }, { refundedAmountPaise: { $exists: false } }] },
        { $or: [{ refundStatus: { $in: ['none', 'failed'] } }, { refundStatus: { $exists: false } }] },
      ],
    })
      .sort({ payoutAvailableAt: 1 })
      .limit(50)
      .select('_id')
      .lean();

    const errors = [];
    for (const dueOrder of dueOrders) {
      try {
        await createAutomaticPayout(dueOrder._id, now);
      } catch (error) {
        console.error('Automatic payout record creation failed:', error);
        errors.push({ orderId: String(dueOrder._id), error: error.message || 'Payout record creation failed.' });
      }
    }

    const queuedPayouts = await Payout.find({ source: 'automatic', status: 'requested' })
      .sort({ requestedAt: 1 })
      .limit(50)
      .populate('sellerId', 'name displayName email razorpayLinkedAccountId razorpayLinkedAccountStatus razorpayLinkedAccountApprovalStatus')
      .select('_id sellerId')
      .lean();
    let submitted = 0;
    let deferred = 0;
    for (const payout of queuedPayouts) {
      if (!hasVerifiedPayoutAccount(payout.sellerId)) {
        deferred += 1;
        continue;
      }

      try {
        const approvalUrl = new URL(`/api/admin/payouts/${payout._id}/approve`, request.url);
        const response = await fetch(approvalUrl, {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) {
          let result;
          try {
            result = await response.json();
          } catch {
            result = null;
          }
          errors.push({
            payoutId: String(payout._id),
            error: result?.error || `Payout processing failed (${response.status}); the approval response was invalid.`,
          });
        } else {
          submitted += 1;
        }
      } catch (error) {
        errors.push({
          payoutId: String(payout._id),
          error: error.message || 'The payout runner could not reach the approval handler.',
        });
      }
    }

    return NextResponse.json({
      data: {
        dueOrders: dueOrders.length,
        queuedPayouts: queuedPayouts.length,
        submitted,
        deferred,
        errors,
      },
    });
  } catch (error) {
    console.error('Automatic payout runner failed:', error);
    return NextResponse.json({ error: error.message || 'Unable to run automatic payouts.' }, { status: 500 });
  }
}
