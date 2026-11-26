import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../lib/db/mongoose';
import Order from '../../../lib/db/models/Order';
import Product from '../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { getStripe } from '../../../lib/stripe';

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Sign in with a buyer account to checkout.' }, { status: user ? 403 : 401 });
    }

    const { productId } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }
    const product = await Product.findOne({ _id: productId, status: 'Published' });
    if (!product) return NextResponse.json({ error: 'Product is unavailable.' }, { status: 404 });
    if (!Number.isFinite(product.price) || product.price <= 0) {
      return NextResponse.json({ error: 'Product price must be greater than zero for checkout.' }, { status: 400 });
    }

    const order = await Order.create({
      buyerId: user._id,
      sellerId: product.sellerId,
      productId: product._id,
      productTitle: product.title,
      amount: product.price,
    });

    try {
      const stripe = getStripe();
      const origin = new URL(request.url).origin;
      const checkoutSession = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: user.email,
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(product.price * 100),
            product_data: { name: product.title },
          },
        }],
        metadata: { orderId: String(order._id) },
        payment_intent_data: { metadata: { orderId: String(order._id) } },
        success_url: `${origin}/order/confirmed?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/order/failed?product=${product._id}`,
      });

      order.stripeCheckoutSessionId = checkoutSession.id;
      await order.save();
      return NextResponse.json({ url: checkoutSession.url });
    } catch (error) {
      await Order.findByIdAndUpdate(order._id, { status: 'failed' });
      throw error;
    }
  } catch (error) {
    console.error('Checkout session creation failed:', error);
    const status = error.message === 'STRIPE_SECRET_KEY is not configured.' ? 503 : 500;
    return NextResponse.json({ error: status === 503 ? error.message : 'Unable to start checkout.' }, { status });
  }
}
