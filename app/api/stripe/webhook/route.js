import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Order from '../../../../lib/db/models/Order';
import Product from '../../../../lib/db/models/Product';
import { getStripe } from '../../../../lib/stripe';

export const runtime = 'nodejs';

export async function POST(request) {
  const signature = request.headers.get('stripe-signature');
  if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Stripe webhook is not configured.' }, { status: 400 });
  }

  let event;
  try {
    const stripe = getStripe();
    const payload = await request.text();
    event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error);
    return NextResponse.json({ error: 'Invalid Stripe webhook signature.' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    if (event.type === 'checkout.session.completed') {
      const checkoutSession = event.data.object;
      const orderId = checkoutSession.metadata?.orderId;
      if (orderId) {
        const order = await Order.findOneAndUpdate(
          { _id: orderId, status: 'pending' },
          { status: 'paid', stripePaymentIntentId: String(checkoutSession.payment_intent || '') },
          { new: true },
        );
        if (order) await Product.updateOne({ _id: order.productId }, { $inc: { sales: 1 } });
      }
    } else if (event.type === 'checkout.session.expired') {
      const checkoutSession = event.data.object;
      const orderId = checkoutSession.metadata?.orderId;
      if (orderId) await Order.findOneAndUpdate({ _id: orderId, status: 'pending' }, { status: 'failed' });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook processing failed:', error);
    return NextResponse.json({ error: 'Unable to process payment event.' }, { status: 500 });
  }
}
