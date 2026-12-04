import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema({
  _id: { type: String, default: 'global' },
  platformName: { type: String, required: true, trim: true, maxlength: 100, default: 'codeVALT Marketplace' },
  supportEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, default: 'support@vendo.com' },
  contactAddress: { type: String, trim: true, maxlength: 250, default: 'hello@vendo.com' },
  sellerApproval: { type: Boolean, default: true },
  productModeration: { type: Boolean, default: true },
  buyerDownloads: { type: Boolean, default: true },
  commission: { type: Number, min: 0, max: 100, default: 20 },
  payoutSchedule: { type: String, enum: ['Weekly', 'Every 2 weeks', 'Monthly'], default: 'Weekly' },
  payoutMode: { type: String, enum: ['manual', 'automatic'], default: 'manual' },
  liveTransfersEnabled: { type: Boolean, default: false },
  paymentAlertsEnabled: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.PlatformSettings || mongoose.model('PlatformSettings', platformSettingsSchema);
