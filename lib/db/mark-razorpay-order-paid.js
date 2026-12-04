import Order from './models/Order';
import Product from './models/Product';
import User from './models/User';
import { getPlatformSettings } from './platform-settings';
import { calculateCommission, getPayoutAvailabilityDate } from '../payouts';

export default async function markRazorpayOrderPaid(razorpayOrderId, paymentId) {
  const pendingOrder = await Order.findOne({ razorpayOrderId, status: 'pending' });
  if (!pendingOrder) return Order.findOne({ razorpayOrderId }).lean();

  const [settings, seller] = await Promise.all([
    getPlatformSettings(),
    pendingOrder.sellerId ? User.findOne({ _id: pendingOrder.sellerId, role: 'seller' }).select('_id').lean() : null,
  ]);
  const paidAt = new Date();
  const sellerHasShare = Boolean(seller) && pendingOrder.currency === 'INR';
  const { commissionAmount, sellerShareBeforeFees } = calculateCommission(
    pendingOrder.amount,
    settings.commission,
  );
  const payoutAvailableAt = sellerHasShare
    ? getPayoutAvailabilityDate(paidAt, settings.payoutSchedule)
    : null;
  const order = await Order.findOneAndUpdate(
    { _id: pendingOrder._id, status: 'pending' },
    {
      status: 'paid',
      razorpayPaymentId: paymentId,
      paidAt,
      commissionRate: settings.commission,
      commissionAmount,
      sellerShareBeforeFees,
      payoutMode: settings.payoutMode,
      payoutSchedule: settings.payoutSchedule,
      payoutAvailableAt,
      payoutStatus: sellerHasShare && sellerShareBeforeFees > 0 ? 'available' : 'unavailable',
    },
    { new: true },
  );
  if (!order) return Order.findOne({ razorpayOrderId }).lean();
  await Product.updateOne({ _id: order.productId }, { $inc: { sales: 1 } });
  return order;
}
