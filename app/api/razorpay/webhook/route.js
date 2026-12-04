import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import Order from '../../../../lib/db/models/Order';
import Payout from '../../../../lib/db/models/Payout';
import Refund from '../../../../lib/db/models/Refund';
import WebhookEvent from '../../../../lib/db/models/WebhookEvent';
import markRazorpayOrderPaid from '../../../../lib/db/mark-razorpay-order-paid';
import { verifyHmacSignature } from '../../../../lib/razorpay';
import { syncRefundStatus } from '../../../../lib/db/sync-refund-status';
import { notifyPayoutStatus } from '../../../../lib/notifications/payout-notifications';
import { notifyAdmins, notifyUsers } from '../../../../lib/notifications/create-notification';

export const runtime = 'nodejs';

async function claimWebhookEvent(eventId, eventType) {
  let record = await WebhookEvent.findOne({ eventId }).lean();
  if (!record) {
    try {
      await WebhookEvent.create({ eventId, eventType });
      return true;
    } catch (error) {
      if (error.code !== 11000) throw error;
      record = await WebhookEvent.findOne({ eventId }).lean();
    }
  }
  if (!record || record.status === 'processed') return false;

  const staleBefore = new Date(Date.now() - 5 * 60 * 1000);
  if (record.status === 'processing' && record.updatedAt > staleBefore) return false;

  const claimed = await WebhookEvent.findOneAndUpdate(
    { _id: record._id, status: record.status, updatedAt: record.updatedAt },
    {
      $set: { status: 'processing', eventType, error: '' },
      $inc: { attempts: 1 },
    },
    { new: true },
  );
  return Boolean(claimed);
}

export async function POST(request) {
  const signature = request.headers.get('x-razorpay-signature');
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' }, { status: 503 });
  }
  if (!signature) {
    return NextResponse.json({ error: 'Razorpay webhook signature is required.' }, { status: 400 });
  }

  const payload = await request.text();
  if (!verifyHmacSignature(payload, signature, secret)) {
    return NextResponse.json({ error: 'Invalid Razorpay webhook signature.' }, { status: 400 });
  }

  const providerEventId = request.headers.get('x-razorpay-event-id') || '';
  const eventId = createHash('sha256').update(payload).digest('hex');
  let eventClaimed = false;
  try {
    await connectToDatabase();
    eventClaimed = await claimWebhookEvent(eventId, 'unknown');
    if (!eventClaimed) return NextResponse.json({ received: true });

    await WebhookEvent.updateOne({ eventId, status: 'processing' }, { $set: { providerEventId } });
    const event = JSON.parse(payload);
    await WebhookEvent.updateOne({ eventId, status: 'processing' }, { $set: { eventType: event.event || 'unknown' } });
    if (event.event === 'payment.captured') {
      const payment = event.payload?.payment?.entity;
      if (!payment?.id || !payment.order_id) {
        const error = new Error('Razorpay captured-payment event is incomplete.');
        error.statusCode = 400;
        throw error;
      }

      const order = await Order.findOne({ razorpayOrderId: payment.order_id }).lean();
      if (order && (payment.amount !== Math.round(order.amount * 100) || payment.currency !== order.currency)) {
        const error = new Error('Captured payment does not match the order.');
        error.statusCode = 400;
        throw error;
      }
      if (order) await markRazorpayOrderPaid(payment.order_id, payment.id);
    } else if (event.event === 'payment.failed') {
      const payment = event.payload?.payment?.entity;
      if (!payment?.id || !payment.order_id) {
        const error = new Error('Razorpay failed-payment event is incomplete.');
        error.statusCode = 400;
        throw error;
      }
      const order = await Order.findOne({
        razorpayOrderId: payment.order_id,
        status: 'pending',
      }).select('buyerId productTitle').lean();
      if (order) {
        await notifyUsers([order.buyerId], {
          type: 'payment_failed',
          title: 'Payment attempt failed',
          message: `Your payment attempt for "${order.productTitle}" was not completed.`,
          href: '/buyer/purchases',
          dedupeKey: `payment-failed:${payment.id}`,
        });
      }
    } else if (['transfer.processed', 'transfer.failed', 'transfer.reversed', 'transfer.partially_reversed'].includes(event.event)) {
      const transfer = event.payload?.transfer?.entity;
      if (!transfer?.id) {
        const error = new Error('Razorpay transfer event is incomplete.');
        error.statusCode = 400;
        throw error;
      }

      const payoutId = transfer.notes?.payoutId;
      const payout = mongoose.Types.ObjectId.isValid(payoutId)
        ? await Payout.findById(payoutId)
        : await Payout.findOne({ razorpayTransferId: transfer.id });
      if (payout && payout.razorpayTransferId && payout.razorpayTransferId !== transfer.id) {
        const error = new Error('Transfer event does not match the payout record.');
        error.statusCode = 409;
        throw error;
      }

      if (payout) {
        const status = {
          'transfer.processed': 'processed',
          'transfer.failed': 'failed',
          'transfer.reversed': 'reversed',
          'transfer.partially_reversed': 'partially_reversed',
        }[event.event];
        const allowedStatuses = ['reversed', 'partially_reversed'].includes(status)
          ? ['processing', 'pending', 'processed', 'needs_review']
          : ['processing', 'pending', 'needs_review'];
        const payoutChanges = {
          status,
          razorpayTransferId: transfer.id,
          error: transfer.error?.description || '',
        };
        if (status === 'processed') payoutChanges.processedAt = new Date();
        const update = await Payout.updateOne(
          {
            _id: payout._id,
            status: { $in: allowedStatuses },
            ...(payout.razorpayTransferId ? { razorpayTransferId: transfer.id } : {}),
          },
          { $set: payoutChanges },
        );
        if (update.matchedCount) {
          await Order.updateOne(
            { _id: payout.orderId, payoutId: payout._id },
            {
              $set: {
                payoutStatus: status,
                razorpayTransferId: transfer.id,
                razorpayTransferStatus: transfer.status || status,
              },
            },
          );
          await notifyPayoutStatus(payout, status, transfer.id);
        }
      }
    } else if (['refund.created', 'refund.processed', 'refund.failed'].includes(event.event)) {
      const refund = event.payload?.refund?.entity;
      if (!refund?.id) {
        const error = new Error('Razorpay refund event is incomplete.');
        error.statusCode = 400;
        throw error;
      }

      const lookup = [{ razorpayRefundId: refund.id }];
      if (mongoose.Types.ObjectId.isValid(refund.notes?.appRefundId)) {
        lookup.push({ _id: refund.notes.appRefundId });
      }
      const refundRecord = await Refund.findOne({ $or: lookup }).lean();
      if (refundRecord) {
        const status = event.event === 'refund.processed' || refund.status === 'processed'
          ? 'processed'
          : event.event === 'refund.failed' || refund.status === 'failed'
            ? 'failed'
            : 'pending';
        await syncRefundStatus(refundRecord._id, status, {
          razorpayRefundId: refund.id,
          error: refund.error?.description || '',
          paymentAmountRefunded: event.payload?.payment?.entity?.amount_refunded,
        });
      } else if (refund.payment_id) {
        const order = await Order.findOne({ razorpayPaymentId: refund.payment_id })
          .select('buyerId productTitle')
          .lean();
        if (order) {
          const status = event.event === 'refund.processed' || refund.status === 'processed'
            ? 'processed'
            : event.event === 'refund.failed' || refund.status === 'failed'
              ? 'failed'
              : 'pending';
          const dedupeKey = `external-refund:${refund.id}:${status}`;
          const message = status === 'processed'
            ? `A refund for "${order.productTitle}" was processed by Razorpay.`
            : status === 'failed'
              ? `A refund for "${order.productTitle}" failed and needs review.`
              : `A refund for "${order.productTitle}" was initiated in Razorpay.`;
          await Promise.all([
            notifyUsers([order.buyerId], {
              type: 'refund_update',
              title: status === 'processed' ? 'Refund processed' : status === 'failed' ? 'Refund unsuccessful' : 'Refund initiated',
              message,
              href: '/buyer/purchases',
              dedupeKey,
            }),
            notifyAdmins({
              type: 'refund_update',
              title: 'Razorpay dashboard refund',
              message: `An external refund for "${order.productTitle}" needs reconciliation.`,
              href: '/admin/payments',
              dedupeKey,
            }),
          ]);
        }
      }
    }
    await WebhookEvent.updateOne(
      { eventId, status: 'processing' },
      { $set: { status: 'processed', processedAt: new Date(), error: '' } },
    );
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing failed:', error);
    if (eventClaimed) {
      await WebhookEvent.updateOne(
        { eventId, status: 'processing' },
        { $set: { status: 'failed', error: error.message || 'Webhook processing failed.' } },
      );
    }
    return NextResponse.json(
      { error: error.message || 'Unable to process Razorpay webhook.' },
      { status: error.statusCode || 500 },
    );
  }
}
