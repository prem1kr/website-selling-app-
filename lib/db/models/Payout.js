import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  productTitle: { type: String, required: true },
  grossAmount: { type: Number, required: true, min: 0 },
  commissionRate: { type: Number, required: true, min: 0, max: 100 },
  commissionAmount: { type: Number, required: true, min: 0 },
  estimatedAmount: { type: Number, required: true, min: 0 },
  amount: { type: Number, default: null, min: 0 },
  feeAmount: { type: Number, default: null, min: 0 },
  taxAmount: { type: Number, default: null, min: 0 },
  currency: { type: String, required: true, default: 'INR' },
  status: {
    type: String,
    enum: ['requested', 'processing', 'pending', 'processed', 'failed', 'needs_review', 'reversed', 'partially_reversed'],
    default: 'requested',
    index: true,
  },
  razorpayTransferId: { type: String, default: '', index: true },
  transferAttempt: { type: Number, min: 0, default: 0 },
  source: { type: String, enum: ['seller_request', 'automatic'], default: 'seller_request' },
  error: { type: String, default: '' },
  requestedAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  processedAt: { type: Date, default: null },
}, { timestamps: true });

payoutSchema.index({ orderId: 1, requestedAt: -1 });

export default mongoose.models.Payout || mongoose.model('Payout', payoutSchema);
