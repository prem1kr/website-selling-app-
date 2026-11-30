import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
  status: { type: String, enum: ['Published', 'Hidden'], default: 'Published', index: true },
  sellerResponse: { type: String, trim: true, maxlength: 1000, default: '' },
  sellerRespondedAt: { type: Date, default: null },
  sellerFlag: { type: Boolean, default: false, index: true },
  sellerFlagReason: { type: String, trim: true, maxlength: 500, default: '' },
}, { timestamps: true });

reviewSchema.index({ productId: 1, status: 1, createdAt: -1 });

export default mongoose.models.Review || mongoose.model('Review', reviewSchema);
