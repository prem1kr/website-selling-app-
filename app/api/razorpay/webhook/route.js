import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Order from '../../../../lib/db/models/Order';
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
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Razorpay webhook processing failed:', error);
    return NextResponse.json({ error: 'Unable to process Razorpay webhook.' }, { status: 500 });
  }
}
