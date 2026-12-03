import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productTitle: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending', index: true },
  razorpayOrderId: { type: String, default: '', index: true },
  razorpayPaymentId: { type: String, default: '', index: true },
  paidAt: { type: Date, default: null },
  commissionRate: { type: Number, min: 0, max: 100, default: null },
  commissionAmount: { type: Number, min: 0, default: null },
  sellerShareBeforeFees: { type: Number, min: 0, default: null },
  payoutSchedule: { type: String, enum: ['Weekly', 'Every 2 weeks', 'Monthly'], default: null },
  payoutAvailableAt: { type: Date, default: null, index: true },
  payoutStatus: {
    type: String,
    enum: ['unavailable', 'available', 'requested', 'processing', 'pending', 'processed', 'failed', 'needs_review', 'reversed', 'partially_reversed'],
    default: 'unavailable',
    index: true,
  },
  payoutId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payout', default: null, index: true },
  razorpayTransferId: { type: String, default: '', index: true },
  razorpayTransferStatus: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
