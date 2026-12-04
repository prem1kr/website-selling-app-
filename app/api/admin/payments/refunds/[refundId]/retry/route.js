import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../../../lib/auth/session';
import Order from '../../../../../../../lib/db/models/Order';
import Refund from '../../../../../../../lib/db/models/Refund';
import { getPlatformSettings } from '../../../../../../../lib/db/platform-settings';
import { getRazorpayCredentials, getRazorpayMode, razorpayRequest } from '../../../../../../../lib/razorpay';
import { syncRefundStatus } from '../../../../../../../lib/db/sync-refund-status';

export async function POST(request, context) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { refundId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(refundId)) {
      return NextResponse.json({ error: 'A valid refund is required.' }, { status: 400 });
    }

    const [refund, settings, credentials] = await Promise.all([
      Refund.findById(refundId),
      getPlatformSettings(),
      Promise.resolve(getRazorpayCredentials()),
    ]);
    if (!refund) return NextResponse.json({ error: 'Refund request not found.' }, { status: 404 });
    if (refund.status !== 'needs_review') {
      return NextResponse.json({ error: 'Only refunds requiring review can be retried.' }, { status: 409 });
    }
    const mode = getRazorpayMode(credentials.keyId);
    if (mode === 'unknown') return NextResponse.json({ error: 'Razorpay API key mode is not recognized.' }, { status: 503 });
    if (mode === 'live' && !settings.liveTransfersEnabled) {
      return NextResponse.json({ error: 'Live Razorpay actions are disabled in Admin Settings.' }, { status: 503 });
    }

    const order = await Order.findOne({ _id: refund.orderId, refundLockId: String(refund._id) }).lean();
    if (!order) return NextResponse.json({ error: 'The order is not locked to this refund; reconcile it before retrying.' }, { status: 409 });
    const response = await razorpayRequest(`payments/${refund.paymentId}/refund`, {
      method: 'POST',
      headers: { 'X-Refund-Idempotency': refund.idempotencyKey },
      body: {
        amount: refund.amountPaise,
        speed: 'normal',
        notes: {
          appRefundId: String(refund._id),
          orderId: String(order._id),
          reason: refund.reason,
        },
      },
    });

    if (
      !response.id
      || (response.payment_id && response.payment_id !== refund.paymentId)
      || (response.amount && response.amount !== refund.amountPaise)
    ) {
      await syncRefundStatus(refund._id, 'needs_review', {
        razorpayRefundId: response.id || '',
        error: 'Razorpay returned refund details that need administrator review.',
      });
      return NextResponse.json({ error: 'Razorpay returned unexpected refund details. Review the refund in Razorpay.' }, { status: 502 });
    }

    const status = response.status === 'processed'
      ? 'processed'
      : response.status === 'failed'
        ? 'failed'
        : 'pending';
    await syncRefundStatus(refund._id, status, {
      razorpayRefundId: response.id,
      error: response.error?.description || '',
    });
    return NextResponse.json({ data: { refundId: response.id, status } });
  } catch (error) {
    console.error('Admin refund retry failed:', error);
    if (error.networkFailure || !error.statusCode || error.statusCode >= 500) {
      return NextResponse.json({ error: error.message || 'Refund status remains uncertain. Review Razorpay before further action.' }, { status: 503 });
    }
    return NextResponse.json({ error: error.message || 'Unable to retry the refund.' }, { status: 502 });
  }
}
