import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../../lib/auth/session';
import Order from '../../../../../../lib/db/models/Order';
import Payout from '../../../../../../lib/db/models/Payout';
import User from '../../../../../../lib/db/models/User';
import { getRazorpayCredentials, getRazorpayMode, razorpayRequest } from '../../../../../../lib/razorpay';
import { calculateTransferAmountPaise, hasVerifiedPayoutAccount } from '../../../../../../lib/payouts';
import { getPlatformSettings } from '../../../../../../lib/db/platform-settings';
import { hasValidCronAuthorization } from '../../../../../../lib/auth/cron';
import { notifyPayoutStatus } from '../../../../../../lib/notifications/payout-notifications';

function isDefinitiveRazorpayRejection(error) {
  return error.statusCode >= 400 && error.statusCode < 500;
}

export async function POST(request, context) {
  try {
    await connectToDatabase();
    const cronAuthorized = hasValidCronAuthorization(request);
    const user = cronAuthorized ? null : await getCurrentUser(request);
    if (!cronAuthorized && !hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { payoutId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(payoutId)) {
      return NextResponse.json({ error: 'A valid payout request is required.' }, { status: 400 });
    }

    const settings = await getPlatformSettings();
    const { keyId } = getRazorpayCredentials();
    const razorpayMode = getRazorpayMode(keyId);
    if (razorpayMode === 'unknown') {
      return NextResponse.json({ error: 'Razorpay API key mode is not recognized.' }, { status: 503 });
    }
    if (razorpayMode === 'live' && !settings.liveTransfersEnabled) {
      return NextResponse.json({ error: 'Live Route transfers are disabled in Admin Settings.' }, { status: 503 });
    }

    const payout = await Payout.findById(payoutId);
    if (!payout) return NextResponse.json({ error: 'Payout request not found.' }, { status: 404 });
    if (cronAuthorized && payout.source !== 'automatic') {
      return NextResponse.json({ error: 'Cron authorization can only process automatic payouts.' }, { status: 403 });
    }
    if (payout.status !== 'requested') {
      return NextResponse.json({ error: 'This payout is not ready for admin approval.' }, { status: 409 });
    }

    const [seller, order] = await Promise.all([
      User.findOne({ _id: payout.sellerId, role: 'seller' }),
      Order.findById(payout.orderId),
    ]);
    if (!hasVerifiedPayoutAccount(seller)) {
      return NextResponse.json({ error: 'Verify and approve an activated Razorpay Route account for this seller first.' }, { status: 409 });
    }
    if (
      !order
      || order.status !== 'paid'
      || String(order.sellerId) !== String(payout.sellerId)
      || order.currency !== 'INR'
      || String(order.payoutId) !== String(payout._id)
      || payout.currency !== order.currency
      || Math.round(payout.grossAmount * 100) !== Math.round(order.amount * 100)
      || Math.round(payout.commissionAmount * 100) !== Math.round((order.commissionAmount || 0) * 100)
      || Math.round(payout.estimatedAmount * 100) !== Math.round((order.sellerShareBeforeFees || 0) * 100)
      || !order.payoutAvailableAt
      || order.payoutAvailableAt > new Date()
      || !order.razorpayPaymentId
      || order.refundLockId
      || (order.refundedAmountPaise || 0) > 0
      || !['none', 'failed', undefined].includes(order.refundStatus)
    ) {
      return NextResponse.json({ error: 'The sale is not eligible for transfer.' }, { status: 409 });
    }

    const account = await razorpayRequest(`v2/accounts/${seller.razorpayLinkedAccountId}`);
    if (
      account.type !== 'route'
      || String(account.email || '').trim().toLowerCase() !== seller.email.toLowerCase()
      || account.status !== 'activated'
    ) {
      return NextResponse.json({ error: 'The seller’s Razorpay Route account must match their email and be activated.' }, { status: 409 });
    }

    const payment = await razorpayRequest(`payments/${order.razorpayPaymentId}`);
    const grossPaise = Math.round(order.amount * 100);
    if (
      payment.status !== 'captured'
      || payment.amount !== grossPaise
      || payment.currency !== 'INR'
    ) {
      return NextResponse.json({ error: 'The captured payment does not match the recorded sale.' }, { status: 409 });
    }
    if (Number.isSafeInteger(payment.amount_refunded) && payment.amount_refunded > 0) {
      const message = 'Razorpay reports a refund for this payment. Reconcile it before releasing the seller share.';
      await Promise.all([
        Payout.updateOne({ _id: payout._id, status: 'requested' }, { $set: { status: 'needs_review', error: message } }),
        Order.updateOne(
          { _id: order._id, payoutId: payout._id, payoutStatus: 'requested' },
          { $set: { payoutStatus: 'needs_review' } },
        ),
      ]);
      await notifyPayoutStatus(payout, 'needs_review');
      return NextResponse.json({ error: message }, { status: 409 });
    }
    if (
      !Number.isSafeInteger(payment.fee)
      || payment.fee < 0
      || !Number.isSafeInteger(payment.tax)
      || payment.tax < 0
    ) {
      return NextResponse.json({ error: 'Razorpay has not returned the settled fee and tax for this payment yet.' }, { status: 409 });
    }

    const transferAmount = calculateTransferAmountPaise(
      order.amount,
      payout.commissionAmount,
      payment.fee,
      payment.tax,
    );
    if (!Number.isSafeInteger(transferAmount) || transferAmount < 100) {
      return NextResponse.json({ error: 'The seller share is below Razorpay Route’s minimum transfer after commission, fees and tax.' }, { status: 409 });
    }

    const claimedPayout = await Payout.findOneAndUpdate(
      { _id: payout._id, status: payout.status },
      {
        $set: {
          status: 'processing',
          reviewedAt: new Date(),
          reviewedBy: user?._id || null,
          error: '',
        },
        $inc: { transferAttempt: 1 },
      },
      { new: true },
    );
    if (!claimedPayout) {
      return NextResponse.json({ error: 'Another administrator is already processing this payout.' }, { status: 409 });
    }

    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        payoutId: payout._id,
        payoutStatus: 'requested',
        $or: [{ refundLockId: '' }, { refundLockId: { $exists: false } }],
        $and: [
          { $or: [{ refundedAmountPaise: 0 }, { refundedAmountPaise: { $exists: false } }] },
          { $or: [{ refundStatus: { $in: ['none', 'failed'] } }, { refundStatus: { $exists: false } }] },
        ],
      },
      { $set: { payoutStatus: 'processing' } },
      { new: true },
    );
    if (!claimedOrder) {
      await Payout.updateOne({ _id: payout._id, status: 'processing' }, { $set: { status: 'needs_review', error: 'Sale state changed before transfer.' } });
      await notifyPayoutStatus(payout, 'needs_review');
      return NextResponse.json({ error: 'The sale state changed before transfer. Review this payout.' }, { status: 409 });
    }

    let result;
    try {
      result = await razorpayRequest(`payments/${order.razorpayPaymentId}/transfers`, {
        method: 'POST',
        body: {
          transfers: [{
            account: seller.razorpayLinkedAccountId,
            amount: transferAmount,
            currency: 'INR',
            notes: { payoutId: String(payout._id), orderId: String(order._id) },
            linked_account_notes: ['orderId'],
          }],
        },
      });
    } catch (error) {
      const status = isDefinitiveRazorpayRejection(error) ? 'failed' : 'needs_review';
      const message = error.message || 'Razorpay transfer could not be confirmed.';
      await Promise.all([
        Payout.updateOne({ _id: payout._id, status: 'processing' }, { $set: { status, error: message } }),
        Order.updateOne(
          { _id: order._id, payoutId: payout._id, payoutStatus: 'processing' },
          { $set: { payoutStatus: status, razorpayTransferStatus: status } },
        ),
      ]);
      await notifyPayoutStatus(payout, status);
      return NextResponse.json({ error: message, status }, { status: status === 'failed' ? 502 : 503 });
    }

    const transfer = result.items?.[0];
    if (!transfer?.id) {
      const message = 'Razorpay did not confirm a transfer ID. Review the payment in the Razorpay Dashboard before retrying.';
      await Promise.all([
        Payout.updateOne({ _id: payout._id, status: 'processing' }, { $set: { status: 'needs_review', error: message } }),
        Order.updateOne(
          { _id: order._id, payoutId: payout._id, payoutStatus: 'processing' },
          { $set: { payoutStatus: 'needs_review', razorpayTransferStatus: 'unknown' } },
        ),
      ]);
      await notifyPayoutStatus(payout, 'needs_review');
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const transferStatus = transfer.status === 'processed' ? 'processed' : transfer.status === 'failed' ? 'failed' : 'pending';
    const transferMatchesRequest = transfer.entity === 'transfer'
      && transfer.source === order.razorpayPaymentId
      && transfer.recipient === seller.razorpayLinkedAccountId
      && transfer.amount === transferAmount
      && transfer.currency === 'INR';
    if (!transferMatchesRequest) {
      const message = 'Razorpay transfer details did not match the approved sale. Review it in the Razorpay Dashboard.';
      await Promise.all([
        Payout.updateOne(
          { _id: payout._id },
          {
            $set: {
              razorpayTransferId: transfer.id,
              amount: Number.isSafeInteger(transfer.amount) ? transfer.amount / 100 : null,
              status: 'needs_review',
              error: message,
            },
          },
        ),
        Order.updateOne(
          { _id: order._id, payoutId: payout._id },
          {
            $set: {
              payoutStatus: 'needs_review',
              razorpayTransferId: transfer.id,
              razorpayTransferStatus: 'unknown',
            },
          },
        ),
      ]);
      await notifyPayoutStatus(payout, 'needs_review', transfer.id);
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const transferValues = {
      razorpayTransferId: transfer.id,
      amount: transfer.amount / 100,
      feeAmount: payment.fee / 100,
      taxAmount: payment.tax / 100,
      error: transfer.error?.description || '',
    };
    if (transferStatus === 'processed') transferValues.processedAt = new Date();
    await Payout.updateOne(
      { _id: payout._id },
      { $set: transferValues },
    );
    await Payout.updateOne(
      { _id: payout._id, status: 'processing' },
      { $set: { status: transferStatus } },
    );
    await Order.updateOne(
      { _id: order._id, payoutId: payout._id, payoutStatus: 'processing' },
      {
        $set: {
          payoutStatus: transferStatus,
          razorpayTransferId: transfer.id,
          razorpayTransferStatus: transfer.status || 'pending',
        },
      },
    );
    const finalPayout = await Payout.findById(payout._id).lean();
    if (finalPayout) await notifyPayoutStatus(finalPayout);

    return NextResponse.json({
      data: {
        payoutId: String(payout._id),
        status: transferStatus,
        amount: transfer.amount / 100,
        currency: 'INR',
        transferId: transfer.id,
      },
    });
  } catch (error) {
    console.error('Admin payout transfer failed:', error);
    const status = error.statusCode === 404 ? 404 : error.statusCode && error.statusCode < 500 ? 400 : 502;
    return NextResponse.json({ error: error.message || 'Unable to process this payout.' }, { status });
  }
}
