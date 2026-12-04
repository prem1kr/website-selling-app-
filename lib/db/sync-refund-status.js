import Order from './models/Order';
import Refund from './models/Refund';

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

  const order = await Order.findById(refundRecord.orderId).select('amount refundLockId').lean();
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
  return refundRecord;
}
