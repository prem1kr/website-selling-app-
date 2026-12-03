import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../lib/db/mongoose';
import Order from '../../../lib/db/models/Order';
import Product from '../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { getRazorpayCredentials, razorpayRequest, toMinorUnits } from '../../../lib/razorpay';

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
    if (product.currency !== 'INR') {
      return NextResponse.json({ error: 'This product price has not been converted to INR yet.' }, { status: 409 });
    }

    const { keyId } = getRazorpayCredentials();

    const order = await Order.create({
      buyerId: user._id,
      sellerId: product.sellerId,
      productId: product._id,
      productTitle: product.title,
      amount: product.price,
      currency: 'INR',
    });

    try {
      const paymentOrder = await razorpayRequest('orders', {
        method: 'POST',
        body: {
          amount: toMinorUnits(product.price),
          currency: 'INR',
          receipt: String(order._id),
          notes: { databaseOrderId: String(order._id) },
        },
      });
      if (!paymentOrder.id) throw new Error('Razorpay did not return an order ID.');
      order.razorpayOrderId = paymentOrder.id;
      await order.save();
      return NextResponse.json({
        keyId,
        orderId: paymentOrder.id,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        productName: product.title,
        prefill: { name: user.name || '', email: user.email || '' },
      });
    } catch (error) {
      await Order.findByIdAndUpdate(order._id, { status: 'failed' });
      throw error;
    }
  } catch (error) {
    console.error('Checkout session creation failed:', error);
    const status = error.message.includes('RAZORPAY_KEY_ID') ? 503 : 502;
    return NextResponse.json({ error: status === 503 ? error.message : error.message || 'Unable to start checkout.' }, { status });
  }
}
