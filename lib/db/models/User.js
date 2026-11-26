import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], required: true, default: 'buyer' },
  isActive: { type: Boolean, default: true },
  username: { type: String, trim: true, maxlength: 40, default: '' },
  displayName: { type: String, trim: true, maxlength: 100, default: '' },
  storeCategory: { type: String, trim: true, maxlength: 80, default: '' },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  country: { type: String, trim: true, maxlength: 80, default: '' },
  language: { type: String, trim: true, maxlength: 40, default: '' },
  company: { type: String, trim: true, maxlength: 120, default: '' },
  address: { type: String, trim: true, maxlength: 250, default: '' },
  city: { type: String, trim: true, maxlength: 100, default: '' },
  state: { type: String, trim: true, maxlength: 100, default: '' },
  postalCode: { type: String, trim: true, maxlength: 30, default: '' },
  website: { type: String, trim: true, maxlength: 200, default: '' },
  bio: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
