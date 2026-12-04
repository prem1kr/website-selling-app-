import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../../lib/auth/session';
import Order from '../../../../../../lib/db/models/Order';
import Payout from '../../../../../../lib/db/models/Payout';
import User from '../../../../../../lib/db/models/User';
import { razorpayRequest } from '../../../../../../lib/razorpay';

export async function POST(request, context) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { payoutId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(payoutId)) {
      return NextResponse.json({ error: 'A valid payout request is required.' }, { status: 400 });
    }
    const payout = await Payout.findById(payoutId);
    if (!payout) return NextResponse.json({ error: 'Payout request not found.' }, { status: 404 });
    if (payout.status !== 'failed' || payout.razorpayTransferId) {
      return NextResponse.json({ error: 'Only definitively failed payouts without a transfer ID can be retried.' }, { status: 409 });
    }

    const [order, seller] = await Promise.all([
      Order.findOne({
        _id: payout.orderId,
        payoutId: payout._id,
        status: 'paid',
        payoutStatus: 'failed',
        razorpayPaymentId: { $ne: '' },
      }).lean(),
      User.findOne({ _id: payout.sellerId, role: 'seller' }).select('razorpayLinkedAccountId').lean(),
    ]);
    if (!order || !seller?.razorpayLinkedAccountId) {
      return NextResponse.json({ error: 'The payout is not linked to an eligible paid order and seller account.' }, { status: 409 });
    }

    const transfers = await razorpayRequest(`payments/${order.razorpayPaymentId}/transfers?count=100`);
    if (!Array.isArray(transfers.items) || transfers.has_more) {
      return NextResponse.json({ error: 'Razorpay transfer history is incomplete. Do not retry until it is fully reconciled.' }, { status: 503 });
    }
    const existingTransfer = transfers.items.find((transfer) => (
      transfer.notes?.payoutId === String(payout._id)
      || (transfer.source === order.razorpayPaymentId && transfer.recipient === seller.razorpayLinkedAccountId)
    ));
    if (existingTransfer) {
      return NextResponse.json({ error: 'A Razorpay transfer record exists. Reconcile it before attempting any further transfer.' }, { status: 409 });
    }

    const claimedOrder = await Order.findOneAndUpdate(
      { _id: order._id, payoutId: payout._id, payoutStatus: 'failed' },
      { $set: { payoutStatus: 'requested' } },
      { new: true },
    );
    if (!claimedOrder) return NextResponse.json({ error: 'The sale state changed during reconciliation.' }, { status: 409 });

    const updatedPayout = await Payout.findOneAndUpdate(
      { _id: payout._id, status: 'failed', razorpayTransferId: '' },
      { $set: { status: 'requested', error: '' } },
      { new: true },
    );
    if (!updatedPayout) {
      await Order.updateOne(
        { _id: order._id, payoutId: payout._id, payoutStatus: 'requested' },
        { $set: { payoutStatus: 'failed' } },
      );
      return NextResponse.json({ error: 'The payout state changed during reconciliation.' }, { status: 409 });
    }

    return NextResponse.json({ data: { id: String(updatedPayout._id), status: updatedPayout.status } });
  } catch (error) {
    console.error('Admin payout retry reconciliation failed:', error);
    const status = error.statusCode && error.statusCode < 500 ? 502 : 503;
    return NextResponse.json({ error: error.message || 'Unable to safely reconcile this payout.' }, { status });
  }
}
