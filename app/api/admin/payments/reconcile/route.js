import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../lib/auth/session';
import Order from '../../../../../lib/db/models/Order';
import Payout from '../../../../../lib/db/models/Payout';
import User from '../../../../../lib/db/models/User';
import { razorpayRequest } from '../../../../../lib/razorpay';

async function saveReconciliation(orderId, status, message) {
  await Order.updateOne(
    { _id: orderId },
    { $set: { reconciliationStatus: status, reconciliationMessage: message, lastReconciledAt: new Date() } },
  );
}

export async function POST(request) {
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
      return NextResponse.json({ error: 'A valid payment order is required.' }, { status: 400 });
    }
    const { orderId } = body || {};
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: 'A valid payment order is required.' }, { status: 400 });
    }
    order = await Order.findById(orderId);
    if (!order || order.status !== 'paid' || !order.razorpayPaymentId) {
      return NextResponse.json({ error: 'A captured marketplace payment is required for reconciliation.' }, { status: 409 });
    }

    const payment = await razorpayRequest(`payments/${order.razorpayPaymentId}`);
    const paymentMatches = payment.id === order.razorpayPaymentId
      && payment.status === 'captured'
      && payment.amount === Math.round(order.amount * 100)
      && payment.currency === order.currency;
    if (!paymentMatches) {
      const message = 'Razorpay payment status, amount, or currency does not match the marketplace order.';
      await saveReconciliation(order._id, 'mismatch', message);
      return NextResponse.json({ error: message }, { status: 409 });
    }
    const gatewayRefundedPaise = Number.isSafeInteger(payment.amount_refunded) ? payment.amount_refunded : null;
    if (gatewayRefundedPaise !== null && gatewayRefundedPaise !== (order.refundedAmountPaise || 0)) {
      const gatewayRefundStatus = gatewayRefundedPaise >= Math.round(order.amount * 100)
        ? 'refunded'
        : gatewayRefundedPaise > 0
          ? 'partially_refunded'
          : 'none';
      const message = gatewayRefundedPaise > (order.refundedAmountPaise || 0)
        ? 'Razorpay reports a refund not recorded in this marketplace. Review the refund and seller recovery before any transfer.'
        : 'The marketplace refund total does not match Razorpay. Review the refund ledger before any transfer.';
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            ...(gatewayRefundedPaise > (order.refundedAmountPaise || 0) ? {
              refundedAmountPaise: gatewayRefundedPaise,
              refundStatus: gatewayRefundStatus,
            } : {}),
            reconciliationStatus: 'mismatch',
            reconciliationMessage: message,
            lastReconciledAt: new Date(),
          },
        },
      );
      return NextResponse.json({
        error: message,
        data: { status: 'mismatch', message, paymentStatus: payment.status, transferStatus: '' },
      }, { status: 409 });
    }

    let payoutMessage = 'Captured payment matches the marketplace order.';
    let reconciledTransferStatus = '';
    const payout = order.payoutId ? await Payout.findById(order.payoutId) : null;
    if (payout) {
      const [transfers, seller] = await Promise.all([
        razorpayRequest(`payments/${order.razorpayPaymentId}/transfers?count=100`),
        User.findOne({ _id: payout.sellerId, role: 'seller' }).select('razorpayLinkedAccountId').lean(),
      ]);
      if (!Array.isArray(transfers.items)) {
        throw new Error('Razorpay returned an invalid transfer listing; payout reconciliation is incomplete.');
      }
      if (transfers.has_more) {
        throw new Error('Razorpay returned a paginated transfer listing; review the full transfer history before reconciling.');
      }

      const transfer = transfers.items.find((item) => item.id === payout.razorpayTransferId)
        || transfers.items.find((item) => item.notes?.payoutId === String(payout._id))
        || transfers.items.find((item) => (
          item.source === order.razorpayPaymentId
          && item.recipient === seller?.razorpayLinkedAccountId
        ));
      if (!transfer) {
        const unresolved = ['processing', 'pending', 'needs_review'].includes(payout.status);
        payoutMessage = unresolved
          ? 'No transfer was found in the latest Razorpay listing. Do not retry until its status is confirmed.'
          : 'No Razorpay transfer exists for this payout.';
        await saveReconciliation(order._id, unresolved || payout.razorpayTransferId ? 'mismatch' : 'matched', payoutMessage);
        return NextResponse.json({
          ...(unresolved || payout.razorpayTransferId ? { error: payoutMessage } : {}),
          data: {
            status: unresolved || payout.razorpayTransferId ? 'mismatch' : 'matched',
            message: payoutMessage,
            paymentStatus: payment.status,
            transferStatus: '',
          },
        }, { status: unresolved || payout.razorpayTransferId ? 409 : 200 });
      }

      const transferMatches = transfer.entity === 'transfer'
        && Boolean(transfer.id)
        && Number.isSafeInteger(transfer.amount)
        && transfer.source === order.razorpayPaymentId
        && transfer.recipient === seller?.razorpayLinkedAccountId
        && transfer.currency === order.currency
        && (payout.amount == null || Math.round(payout.amount * 100) === transfer.amount);
      if (!transferMatches) {
        const message = 'Razorpay transfer details do not match the marketplace payout.';
        await saveReconciliation(order._id, 'mismatch', message);
        return NextResponse.json({ error: message }, { status: 409 });
      }

      const transferStatus = {
        processed: 'processed',
        failed: 'failed',
        reversed: 'reversed',
        partially_reversed: 'partially_reversed',
      }[transfer.status] || 'pending';
      reconciledTransferStatus = transferStatus;
      await Payout.updateOne(
        { _id: payout._id, status: { $in: ['requested', 'processing', 'pending', 'needs_review', 'processed', 'failed', 'reversed', 'partially_reversed'] } },
        {
          $set: {
            status: transferStatus,
            razorpayTransferId: transfer.id,
            error: transfer.error?.description || '',
            ...(transferStatus === 'processed' ? { processedAt: new Date() } : {}),
          },
        },
      );
      await Order.updateOne(
        { _id: order._id, payoutId: payout._id },
        {
          $set: {
            payoutStatus: transferStatus,
            razorpayTransferId: transfer.id,
            razorpayTransferStatus: transfer.status || transferStatus,
          },
        },
      );
      payoutMessage = `Captured payment and ${transferStatus} Route transfer match Razorpay.`;
    }

    await saveReconciliation(order._id, 'matched', payoutMessage);
    return NextResponse.json({
      data: {
        status: 'matched',
        message: payoutMessage,
        paymentStatus: payment.status,
        transferStatus: reconciledTransferStatus,
      },
    });
  } catch (error) {
    console.error('Admin payment reconciliation failed:', error);
    if (order?._id) {
      await saveReconciliation(order._id, 'error', error.message || 'Razorpay reconciliation failed.');
    }
    return NextResponse.json({ error: error.message || 'Unable to reconcile this payment.' }, { status: 502 });
  }
}
