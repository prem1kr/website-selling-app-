import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: [
      'order_paid',
      'new_order',
      'new_sale',
      'payment_failed',
      'seller_signup',
      'product_submitted',
      'product_approved',
      'product_rejected',
      'seller_approval',
      'payout_requested',
      'payout_update',
      'refund_update',
      'new_review',
      'review_response',
      'review_flagged',
      'review_moderation',
      'announcement',
    ],
    required: true,
  },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 300 },
  href: { type: String, required: true, trim: true, maxlength: 300 },
  dedupeKey: { type: String, required: true, maxlength: 200 },
  readAt: { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true });

export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
