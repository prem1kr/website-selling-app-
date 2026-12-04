import { createHash, randomBytes } from 'node:crypto';
import Session from '../db/models/Session';
import connectToDatabase from '../db/mongoose';

const COOKIE_NAME = 'vendo_session';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    sellerApproved: user.sellerApproved !== false,
    username: user.username,
    profileImage: user.profileImage || '',
    phone: user.phone,
    country: user.country,
    language: user.language,
    company: user.company,
    address: user.address,
    city: user.city,
    state: user.state,
    postalCode: user.postalCode,
    website: user.website,
    bio: user.bio,
    storeCategory: user.storeCategory,
    razorpayLinkedAccountStatus: user.razorpayLinkedAccountStatus || '',
    razorpayLinkedAccountApprovalStatus: user.razorpayLinkedAccountApprovalStatus || 'approved',
    razorpayLinkedAccountMasked: user.razorpayLinkedAccountId
      ? `...${user.razorpayLinkedAccountId.slice(-4)}`
      : '',
    createdAt: user.createdAt,
  };
}

export async function getCurrentUser(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;

  await connectToDatabase();
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate('userId');

  if (!session?.userId || !session.userId.isActive) return null;
  return session.userId;
}

export async function startSession(response, userId) {
  await connectToDatabase();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await Session.create({ tokenHash: hashToken(token), userId, expiresAt });
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  return response;
}

export async function endSession(request, response) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (token) {
    await connectToDatabase();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  });
  return response;
}

export async function userFromRequest(request) {
  const user = await getCurrentUser(request);
  return user ? { user, role: user.role } : null;
}

export function hasRole(user, roles) {
  return Boolean(user && roles.includes(user.role));
}
