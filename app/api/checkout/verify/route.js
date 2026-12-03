import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Order from '../../../../lib/db/models/Order';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import markRazorpayOrderPaid from '../../../../lib/db/mark-razorpay-order-paid';
import { getRazorpayCredentials, razorpayRequest, verifyHmacSignature } from '../../../../lib/razorpay';

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer sign-in required.' }, { status: user ? 403 : 401 });
    }

    const { razorpay_order_id: razorpayOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = await request.json();
    if (
      typeof razorpayOrderId !== 'string'
      || !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId)
      || typeof paymentId !== 'string'
      || !/^pay_[A-Za-z0-9]+$/.test(paymentId)
      || typeof signature !== 'string'
    ) {
      return NextResponse.json({ error: 'Invalid Razorpay payment details.' }, { status: 400 });
    }

    const order = await Order.findOne({ buyerId: user._id, razorpayOrderId });
    if (!order) return NextResponse.json({ error: 'Checkout order not found.' }, { status: 404 });
    if (order.status === 'paid' && order.razorpayPaymentId === paymentId) {
      return NextResponse.json({ data: { orderId: String(order._id), status: order.status } });
    }
    if (order.status !== 'pending') {
      return NextResponse.json({ error: 'This checkout order is no longer payable.' }, { status: 409 });
    }

    const { keySecret } = getRazorpayCredentials();
    if (!verifyHmacSignature(`${razorpayOrderId}|${paymentId}`, signature, keySecret)) {
      return NextResponse.json({ error: 'Razorpay payment signature verification failed.' }, { status: 400 });
    }

    let payment = await razorpayRequest(`payments/${paymentId}`);
    const expectedAmount = Math.round(order.amount * 100);
    if (
      payment.order_id !== razorpayOrderId
      || payment.amount !== expectedAmount
      || payment.currency !== order.currency
    ) {
      return NextResponse.json({ error: 'Payment details do not match this order.' }, { status: 400 });
    }
    if (payment.status === 'authorized') {
      payment = await razorpayRequest(`payments/${paymentId}/capture`, {
        method: 'POST',
        body: { amount: payment.amount, currency: payment.currency },
      });
    }
    if (payment.status !== 'captured') {
      return NextResponse.json({ error: 'Payment has not been captured yet.' }, { status: 409 });
    }

    const paidOrder = await markRazorpayOrderPaid(razorpayOrderId, paymentId);
    if (!paidOrder || paidOrder.status !== 'paid') {
      return NextResponse.json({ error: 'Unable to confirm this payment.' }, { status: 409 });
    }
    return NextResponse.json({ data: { orderId: String(paidOrder._id), status: paidOrder.status } });
  } catch (error) {
    console.error('Razorpay payment verification failed:', error);
    return NextResponse.json({ error: error.message || 'Unable to verify Razorpay payment.' }, { status: 500 });
  }
}
