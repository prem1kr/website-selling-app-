import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';
import Payout from '../../../../lib/db/models/Payout';
import Refund from '../../../../lib/db/models/Refund';
import WebhookEvent from '../../../../lib/db/models/WebhookEvent';
import { getPlatformSettings } from '../../../../lib/db/platform-settings';
import { getRazorpayMode } from '../../../../lib/razorpay';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const staleBefore = new Date(Date.now() - 5 * 60 * 1000);
    const [orders, payouts, refunds, settings, failedWebhooks, staleWebhooks, latestWebhook] = await Promise.all([
      Order.find({ status: 'paid', razorpayPaymentId: { $ne: '' } })
        .sort({ paidAt: -1 })
        .limit(100)
        .select('buyerId productTitle amount currency paidAt razorpayPaymentId commissionRate commissionAmount payoutMode payoutStatus payoutId razorpayTransferId razorpayTransferStatus refundStatus refundedAmountPaise reconciliationStatus reconciliationMessage lastReconciledAt')
        .populate('buyerId', 'name email')
        .lean(),
      Payout.find({})
        .sort({ requestedAt: -1 })
        .limit(100)
        .populate('sellerId', 'name displayName email')
        .lean(),
      Refund.find({})
        .sort({ requestedAt: -1 })
        .limit(100)
        .populate('requestedBy', 'name email')
        .lean(),
      getPlatformSettings(),
      WebhookEvent.countDocuments({ status: 'failed' }),
      WebhookEvent.countDocuments({ status: 'processing', updatedAt: { $lt: staleBefore } }),
      WebhookEvent.findOne({}).sort({ receivedAt: -1 }).select('eventType status receivedAt').lean(),
    ]);

    return NextResponse.json({
      data: {
        razorpayMode: getRazorpayMode(),
        paymentAlertsEnabled: settings.paymentAlertsEnabled,
        commissionDestination: 'primary_razorpay_account',
        webhooks: {
          configured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
          latestEvent: latestWebhook ? {
            type: latestWebhook.eventType,
            status: latestWebhook.status,
            receivedAt: latestWebhook.receivedAt,
          } : null,
          failedCount: failedWebhooks,
          staleProcessingCount: staleWebhooks,
        },
        orders: orders.map((order) => ({
          id: String(order._id),
          buyerName: order.buyerId?.name || 'Buyer',
          buyerEmail: order.buyerId?.email || '',
          productTitle: order.productTitle,
          amount: order.amount,
          currency: order.currency,
          paidAt: order.paidAt,
          paymentId: order.razorpayPaymentId,
          commissionRate: order.commissionRate,
          commissionAmount: order.commissionAmount,
          payoutMode: order.payoutMode,
          payoutStatus: order.payoutStatus,
          payoutId: order.payoutId ? String(order.payoutId) : '',
          transferId: order.razorpayTransferId,
          transferStatus: order.razorpayTransferStatus,
          refundStatus: order.refundStatus,
          refundedAmount: (order.refundedAmountPaise || 0) / 100,
          refundableAmount: Math.max(0, Math.round(order.amount * 100) - (order.refundedAmountPaise || 0)) / 100,
          reconciliationStatus: order.reconciliationStatus,
          reconciliationMessage: order.reconciliationMessage,
          lastReconciledAt: order.lastReconciledAt,
        })),
        payouts: payouts.map((payout) => ({
          id: String(payout._id),
          orderId: String(payout.orderId),
          sellerName: payout.sellerId?.displayName || payout.sellerId?.name || 'Seller',
          sellerEmail: payout.sellerId?.email || '',
          productTitle: payout.productTitle,
          amount: payout.amount,
          estimatedAmount: payout.estimatedAmount,
          currency: payout.currency,
          status: payout.status,
          source: payout.source,
          transferId: payout.razorpayTransferId,
          attempts: payout.transferAttempt,
          error: payout.error,
          requestedAt: payout.requestedAt,
          processedAt: payout.processedAt,
        })),
        refunds: refunds.map((refund) => ({
          id: String(refund._id),
          orderId: String(refund.orderId),
          buyerName: refund.requestedBy?.name || 'Administrator',
          paymentId: refund.paymentId,
          refundId: refund.razorpayRefundId,
          amount: refund.amountPaise / 100,
          currency: refund.currency,
          reason: refund.reason,
          status: refund.status,
          sellerRecoveryStatus: refund.sellerRecoveryStatus,
          sellerRecoveryNotes: refund.sellerRecoveryNotes,
          error: refund.error,
          requestedAt: refund.requestedAt,
          processedAt: refund.processedAt,
        })),
      },
    });
  } catch (error) {
    console.error('Admin payments overview failed:', error);
    return NextResponse.json({ error: 'Unable to load payment operations.' }, { status: 500 });
  }
}
