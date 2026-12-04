import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  providerEventId: { type: String, default: '' },
  eventType: { type: String, required: true, index: true },
  status: { type: String, enum: ['processing', 'processed', 'failed'], default: 'processing', index: true },
  attempts: { type: Number, min: 1, default: 1 },
  error: { type: String, default: '' },
  receivedAt: { type: Date, default: Date.now, index: true },
  processedAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.models.WebhookEvent || mongoose.model('WebhookEvent', webhookEventSchema);
