import Order from './models/Order';
import Refund from './models/Refund';
import { notifyAdmins, notifyUsers } from '../notifications/create-notification';

export async function syncRefundStatus(refundId, status, details = {}) {
  const refund = await Refund.findOneAndUpdate(
    { _id: refundId, status: { $in: ['processing', 'pending', 'needs_review'] } },
    {
      $set: {
        status,
        ...(details.razorpayRefundId ? { razorpayRefundId: details.razorpayRefundId } : {}),
        ...(details.error !== undefined ? { error: details.error } : {}),
        ...(status === 'processed' ? { processedAt: new Date() } : {}),
      },
    },
    { new: true },
  ).lean();

  const refundRecord = refund || await Refund.findById(refundId).lean();
  if (!refundRecord) throw new Error('Refund record was not found while updating its status.');
  const effectiveStatus = refundRecord.status;

  const order = await Order.findById(refundRecord.orderId)
    .select('amount refundLockId buyerId sellerId productTitle')
    .lean();
  if (!order) throw new Error('Order was not found while updating its refund status.');

  const completedRefunds = await Refund.aggregate([
    { $match: { orderId: refundRecord.orderId, status: 'processed' } },
    { $group: { _id: null, amountPaise: { $sum: '$amountPaise' } } },
  ]);
  const refundedAmountPaise = completedRefunds[0]?.amountPaise || 0;
  const fullRefund = refundedAmountPaise >= Math.round(order.amount * 100);
  const orderChanges = {
    refundedAmountPaise,
    refundStatus: fullRefund ? 'refunded' : refundedAmountPaise > 0 ? 'partially_refunded' : effectiveStatus,
  };
  if (['processed', 'failed'].includes(effectiveStatus) && order.refundLockId === String(refundRecord._id)) {
    orderChanges.refundLockId = '';
  }
  if (effectiveStatus === 'processed' && Number.isSafeInteger(details.paymentAmountRefunded)) {
    orderChanges.refundedAmountPaise = Math.max(refundedAmountPaise, details.paymentAmountRefunded);
    orderChanges.refundStatus = orderChanges.refundedAmountPaise >= Math.round(order.amount * 100)
      ? 'refunded'
      : 'partially_refunded';
  }

  await Order.updateOne({ _id: refundRecord.orderId }, { $set: orderChanges });
  const amount = `₹${(refundRecord.amountPaise / 100).toFixed(2)}`;
  const refundTitle = {
    pending: 'Refund requested',
    processed: 'Refund processed',
    failed: 'Refund unsuccessful',
    needs_review: 'Refund needs review',
  }[effectiveStatus];
  const buyerMessage = {
    pending: `A refund of ${amount} for "${order.productTitle}" has been submitted.`,
    processed: `A refund of ${amount} for "${order.productTitle}" was processed.`,
    failed: `The refund for "${order.productTitle}" could not be completed. Contact support if you need help.`,
    needs_review: `The refund request for "${order.productTitle}" is being reviewed.`,
  }[effectiveStatus];
  if (refundTitle && buyerMessage) {
    const dedupeKey = `refund-status:${refundRecord._id}:${effectiveStatus}`;
    await Promise.all([
      notifyUsers([order.buyerId], {
        type: 'refund_update',
        title: refundTitle,
        message: buyerMessage,
        href: '/buyer/purchases',
        dedupeKey,
      }),
      effectiveStatus === 'processed' && refundRecord.sellerRecoveryStatus === 'review_required' && order.sellerId
        ? notifyUsers([order.sellerId], {
          type: 'refund_update',
          title: 'Sale refund needs recovery review',
          message: `A customer refund was processed for "${order.productTitle}". An administrator will review seller recovery.`,
          href: '/seller/payouts',
          dedupeKey: `refund-recovery:${refundRecord._id}`,
        })
        : Promise.resolve(),
      ['failed', 'needs_review'].includes(effectiveStatus)
        ? notifyAdmins({
          type: 'refund_update',
          title: refundTitle,
          message: `Refund for "${order.productTitle}" requires administrator attention.`,
          href: '/admin/payments',
          dedupeKey,
        })
        : Promise.resolve(),
    ]);
  }
  return refundRecord;
}
