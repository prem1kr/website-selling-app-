import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  seller: { type: String, trim: true, default: '' },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  price: { type: Number, required: true, min: 0, max: 10000000 },
  currency: { type: String, enum: ['USD', 'INR'], default: 'USD' },
  sales: { type: Number, default: 0, min: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['Draft', 'Review', 'Published', 'Rejected'], default: 'Review', index: true },
  badge: { type: String, trim: true, maxlength: 40, default: '' },
  version: { type: String, trim: true, maxlength: 40, default: '1.0.0' },
  fileSize: { type: String, trim: true, maxlength: 40, default: '' },
  demoUrl: { type: String, trim: true, maxlength: 500, default: '' },
  sourceFile: { type: String, trim: true, maxlength: 2000, default: '' },
  appFile: { type: String, trim: true, maxlength: 2000, default: '' },
  appFileName: { type: String, trim: true, maxlength: 200, default: '' },
  publicApkDownload: { type: Boolean, default: false },
  readmeFile: { type: String, trim: true, maxlength: 2000, default: '' },
  productImage: { type: String, trim: true, maxlength: 2000, default: '' },
  galleryImages: { type: [String], default: [] },
  demoVideo: { type: String, trim: true, maxlength: 2000, default: '' },
  tech: { type: [String], default: [] },
  features: { type: [String], default: [] },
  includes: { type: [String], default: [] },
  previewImages: { type: [Number], default: [] },
  lastUpdated: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
