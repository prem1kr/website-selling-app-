import Order from './models/Order';
import Product from './models/Product';

export default async function markRazorpayOrderPaid(razorpayOrderId, paymentId) {
  const order = await Order.findOneAndUpdate(
    { razorpayOrderId, status: 'pending' },
    { status: 'paid', razorpayPaymentId: paymentId },
    { new: true },
  );
  if (order) {
    await Product.updateOne({ _id: order.productId }, { $inc: { sales: 1 } });
    return order;
  }
  return Order.findOne({ razorpayOrderId }).lean();
}
