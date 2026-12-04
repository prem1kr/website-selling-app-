import mongoose from 'mongoose';

const refundSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  paymentId: { type: String, required: true, index: true },
  razorpayRefundId: { type: String, default: '', index: true },
  idempotencyKey: { type: String, required: true, unique: true },
  amountPaise: { type: Number, required: true, min: 100 },
  currency: { type: String, required: true, default: 'INR' },
  reason: { type: String, required: true, maxlength: 256 },
  status: { type: String, enum: ['processing', 'pending', 'processed', 'failed', 'needs_review'], default: 'processing', index: true },
  sellerRecoveryStatus: { type: String, enum: ['not_required', 'review_required', 'reviewed'], default: 'not_required' },
  sellerRecoveryNotes: { type: String, default: '', maxlength: 500 },
  sellerRecoveryReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  sellerRecoveryReviewedAt: { type: Date, default: null },
  error: { type: String, default: '' },
  requestedAt: { type: Date, default: Date.now },
  processedAt: { type: Date, default: null },
}, { timestamps: true });

refundSchema.index({ orderId: 1, requestedAt: -1 });

export default mongoose.models.Refund || mongoose.model('Refund', refundSchema);
