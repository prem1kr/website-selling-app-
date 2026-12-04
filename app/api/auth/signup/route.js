import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase from '../../../../lib/db/mongoose';
import User from '../../../../lib/db/models/User';
import { publicUser, startSession } from '../../../../lib/auth/session';
import { getPlatformSettings } from '../../../../lib/db/platform-settings';
import { notifyAdmins, notifyUsers } from '../../../../lib/notifications/create-notification';

export async function POST(request) {
  const body = await request.json();
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const role = body.role;

  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid name and email address.' }, { status: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: 'Password must be between 8 and 128 characters.' }, { status: 400 });
  }
  if (!['buyer', 'seller'].includes(role)) {
    return NextResponse.json({ error: 'Choose buyer or seller account type.' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const passwordHash = await bcrypt.hash(password, 12);
    const settings = await getPlatformSettings();
    const sellerApproved = role !== 'seller' || !settings.sellerApproval;
    const user = await User.create({ name, email, passwordHash, role, displayName: name, sellerApproved });
    if (role === 'seller' && !sellerApproved) {
      await Promise.all([
        notifyUsers([user._id], {
          type: 'seller_approval',
          title: 'Seller application received',
          message: 'Your seller account is awaiting administrator approval.',
          href: '/seller',
          dedupeKey: `seller-application:${user._id}`,
        }),
        notifyAdmins({
          type: 'seller_signup',
          title: 'Seller approval required',
          message: `${user.name} registered as a seller and needs approval.`,
          href: '/admin/sellers',
          dedupeKey: `seller-signup:${user._id}`,
        }),
      ]);
    }
    const response = NextResponse.json({ user: publicUser(user) }, { status: 201 });
    return startSession(response, user._id);
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }
    console.error('Account registration failed:', error);
    if (error.message === 'MONGODB_URI is not configured.') {
      return NextResponse.json({
        error: 'MongoDB is not configured. Add MONGODB_URI to .env.local and restart the development server.',
      }, { status: 503 });
    }
    if (error.syscall === 'querySrv' || (error.code === 'ECONNREFUSED' && error.message?.includes('querySrv'))) {
      return NextResponse.json({
        error: 'Your Node.js DNS resolver cannot reach the Atlas SRV record. Check your DNS, VPN, or firewall settings, or use Atlas’s standard mongodb:// connection string.',
      }, { status: 503 });
    }
    if (error.name === 'MongooseServerSelectionError' || error.name === 'MongoServerError') {
      return NextResponse.json({
        error: 'MongoDB is unavailable. Check the Atlas database user, password, and Network Access settings.',
      }, { status: 503 });
    }
    return NextResponse.json({ error: 'Unable to create the account right now.' }, { status: 500 });
  }
}
