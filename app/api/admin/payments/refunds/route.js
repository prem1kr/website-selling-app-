import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../lib/auth/session';
import Order from '../../../../../lib/db/models/Order';
import Refund from '../../../../../lib/db/models/Refund';
import { getPlatformSettings } from '../../../../../lib/db/platform-settings';
import { getRazorpayCredentials, getRazorpayMode, razorpayRequest } from '../../../../../lib/razorpay';
import { syncRefundStatus } from '../../../../../lib/db/sync-refund-status';
import { toRefundPaise } from '../../../../../lib/payments';

function isLivePaymentActionBlocked(settings, keyId) {
  const mode = getRazorpayMode(keyId);
  if (mode === 'unknown') return 'Razorpay API key mode is not recognized.';
  if (mode === 'live' && !settings.liveTransfersEnabled) {
    return 'Live Razorpay actions are disabled in Admin Settings.';
  }
  return '';
}

export async function POST(request) {
  let refundRecord;
  let order;
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'A valid refund request is required.' }, { status: 400 });
    }
    if (!mongoose.Types.ObjectId.isValid(body?.orderId)) {
      return NextResponse.json({ error: 'A valid paid order is required.' }, { status: 400 });
    }
    const amountPaise = toRefundPaise(body.amount);
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (!amountPaise || !reason || reason.length > 256) {
      return NextResponse.json({ error: 'Enter a refund amount of at least ₹1 and a reason of 1–256 characters.' }, { status: 400 });
    }

    const [settings, credentials] = await Promise.all([
      getPlatformSettings(),
      Promise.resolve(getRazorpayCredentials()),
    ]);
    const blockedReason = isLivePaymentActionBlocked(settings, credentials.keyId);
    if (blockedReason) return NextResponse.json({ error: blockedReason }, { status: 503 });

    order = await Order.findById(body.orderId);
    if (!order || order.status !== 'paid' || order.currency !== 'INR' || !order.razorpayPaymentId) {
      return NextResponse.json({ error: 'Only captured INR orders can be refunded here.' }, { status: 409 });
    }
    if (order.refundLockId) {
      return NextResponse.json({ error: 'A refund for this order is already being processed or requires review.' }, { status: 409 });
    }
    const refundableAmountPaise = Math.max(
      0,
      Math.round(order.amount * 100) - (order.refundedAmountPaise || 0),
    );
    if (amountPaise > refundableAmountPaise) {
      return NextResponse.json({ error: 'The requested amount exceeds the marketplace refundable balance.' }, { status: 409 });
    }
    if (order.payoutStatus === 'processing') {
      return NextResponse.json({ error: 'A seller transfer is currently being submitted. Reconcile it before issuing a refund.' }, { status: 409 });
    }

    refundRecord = new Refund({
      orderId: order._id,
      requestedBy: user._id,
      paymentId: order.razorpayPaymentId,
      amountPaise,
      currency: order.currency,
      reason,
      sellerRecoveryStatus: order.razorpayTransferId || ['processing', 'pending', 'processed', 'needs_review', 'reversed', 'partially_reversed'].includes(order.payoutStatus)
        ? 'review_required'
        : 'not_required',
    });
    refundRecord.idempotencyKey = String(refundRecord._id);
    await refundRecord.save();

    const lockedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        payoutStatus: { $ne: 'processing' },
        $or: [{ refundLockId: '' }, { refundLockId: { $exists: false } }],
      },
      { $set: { refundLockId: String(refundRecord._id), refundStatus: 'pending' } },
      { new: true },
    );
    if (!lockedOrder) {
      await Refund.deleteOne({ _id: refundRecord._id, status: 'processing' });
      return NextResponse.json({ error: 'Another refund request is already being processed for this order.' }, { status: 409 });
    }
    order = lockedOrder;

    const payment = await razorpayRequest(`payments/${order.razorpayPaymentId}`);
    if (
      payment.status !== 'captured'
      || payment.amount !== Math.round(order.amount * 100)
      || payment.currency !== order.currency
      || !Number.isSafeInteger(payment.amount_refunded)
      || payment.amount_refunded < 0
      || payment.amount_refunded > payment.amount
      || amountPaise > payment.amount - payment.amount_refunded
    ) {
      await syncRefundStatus(refundRecord._id, 'failed', { error: 'Razorpay payment details do not permit this refund amount.' });
      return NextResponse.json({ error: 'The payment is not captured or the requested amount exceeds the refundable balance.' }, { status: 409 });
    }

    const response = await razorpayRequest(`payments/${order.razorpayPaymentId}/refund`, {
      method: 'POST',
      headers: { 'X-Refund-Idempotency': refundRecord.idempotencyKey },
      body: {
        amount: amountPaise,
        speed: 'normal',
        notes: {
          appRefundId: String(refundRecord._id),
          orderId: String(order._id),
          reason,
        },
      },
    });

    if (
      !response.id
      || (response.payment_id && response.payment_id !== order.razorpayPaymentId)
      || (response.amount !== undefined && response.amount !== amountPaise)
    ) {
      await syncRefundStatus(refundRecord._id, 'needs_review', {
        razorpayRefundId: response.id || '',
        error: 'Razorpay returned refund details that need administrator review.',
      });
      return NextResponse.json({ error: 'Razorpay accepted a refund request with unexpected details. Review it in Razorpay before retrying.' }, { status: 502 });
    }

    const status = response.status === 'processed'
      ? 'processed'
      : response.status === 'failed'
        ? 'failed'
        : 'pending';
    await syncRefundStatus(refundRecord._id, status, {
      razorpayRefundId: response.id,
      error: response.error?.description || '',
    });
    return NextResponse.json({
      data: {
        id: String(refundRecord._id),
        refundId: response.id,
        status,
        sellerRecoveryStatus: refundRecord.sellerRecoveryStatus,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Admin refund request failed:', error);
    if (refundRecord?._id) {
      const currentRefund = await Refund.findById(refundRecord._id).lean();
      if (currentRefund?.status === 'processing') {
        const status = error.networkFailure || !error.statusCode || error.statusCode >= 500 ? 'needs_review' : 'failed';
        await syncRefundStatus(refundRecord._id, status, {
          error: error.message || 'Razorpay refund could not be confirmed.',
        });
      }
    }
    const status = error.networkFailure || !error.statusCode || error.statusCode >= 500 ? 503 : 502;
    return NextResponse.json({ error: error.message || 'Unable to submit the refund.' }, { status });
  }
}
