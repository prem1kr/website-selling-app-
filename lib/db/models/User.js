import mongoose from 'mongoose';

const themePreferencesSchema = new mongoose.Schema({
  mode: { type: String, enum: ['light', 'dark'], default: 'light' },
  background: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#f4f3ec' },
  surface: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#ffffff' },
  text: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#171916' },
  accent: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#c9f43a' },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], required: true, default: 'buyer' },
  isActive: { type: Boolean, default: true },
  sellerApproved: { type: Boolean, default: true },
  username: { type: String, trim: true, maxlength: 40, default: '' },
  displayName: { type: String, trim: true, maxlength: 100, default: '' },
  profileImage: { type: String, trim: true, maxlength: 2048, default: '' },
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
  razorpayLinkedAccountId: { type: String, trim: true, default: '' },
  razorpayLinkedAccountStatus: { type: String, trim: true, default: '' },
  razorpayLinkedAccountApprovalStatus: { type: String, enum: ['pending', 'approved'], default: 'approved' },
  themePreferences: { type: themePreferencesSchema, default: () => ({}) },
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
