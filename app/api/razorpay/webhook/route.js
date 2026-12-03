import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import Order from '../../../../lib/db/models/Order';
import Payout from '../../../../lib/db/models/Payout';
import markRazorpayOrderPaid from '../../../../lib/db/mark-razorpay-order-paid';
import { verifyHmacSignature } from '../../../../lib/razorpay';

export const runtime = 'nodejs';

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

  try {
    const event = JSON.parse(payload);
    if (event.event === 'payment.captured') {
      const payment = event.payload?.payment?.entity;
      if (!payment?.id || !payment.order_id) {
        return NextResponse.json({ error: 'Razorpay captured-payment event is incomplete.' }, { status: 400 });
      }

      await connectToDatabase();
      const order = await Order.findOne({ razorpayOrderId: payment.order_id }).lean();
      if (!order) return NextResponse.json({ received: true });

      if (payment.amount !== Math.round(order.amount * 100) || payment.currency !== order.currency) {
        return NextResponse.json({ error: 'Captured payment does not match the order.' }, { status: 400 });
      }
      await markRazorpayOrderPaid(payment.order_id, payment.id);
    } else if (['transfer.processed', 'transfer.failed', 'transfer.reversed', 'transfer.partially_reversed'].includes(event.event)) {
      const transfer = event.payload?.transfer?.entity;
      if (!transfer?.id) {
        return NextResponse.json({ error: 'Razorpay transfer event is incomplete.' }, { status: 400 });
      }

      await connectToDatabase();
      const payoutId = transfer.notes?.payoutId;
      const payout = mongoose.Types.ObjectId.isValid(payoutId)
        ? await Payout.findById(payoutId)
        : await Payout.findOne({ razorpayTransferId: transfer.id });
      if (!payout) return NextResponse.json({ received: true });
      if (payout.razorpayTransferId && payout.razorpayTransferId !== transfer.id) {
        return NextResponse.json({ error: 'Transfer event does not match the payout record.' }, { status: 409 });
      }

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
      }
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing failed:', error);
    return NextResponse.json({ error: 'Unable to process Razorpay webhook.' }, { status: 500 });
  }
}
