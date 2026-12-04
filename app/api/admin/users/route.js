import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import User from '../../../../lib/db/models/User';
import { getCurrentUser, hasRole, publicUser } from '../../../../lib/auth/session';
import { notifyUsers } from '../../../../lib/notifications/create-notification';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    const role = new URL(request.url).searchParams.get('role');
    const filter = ['buyer', 'seller', 'admin'].includes(role) ? { role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(500);
    return NextResponse.json({ data: users.map(publicUser) });
  } catch (error) {
    console.error('Admin user listing failed:', error);
    return NextResponse.json({ error: 'Unable to load users.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });

    const { userId, role, isActive, sellerApproved, name, email, phone } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(userId) || (role !== undefined && !['buyer', 'seller'].includes(role))) {
      return NextResponse.json({ error: 'A valid user and optional buyer/seller role are required.' }, { status: 400 });
    }
    if (sellerApproved !== undefined && typeof sellerApproved !== 'boolean') {
      return NextResponse.json({ error: 'Seller approval must be enabled or disabled.' }, { status: 400 });
    }
    if (String(user._id) === String(userId) && role !== undefined) {
      return NextResponse.json({ error: 'You cannot change your own administrator role.' }, { status: 400 });
    }

    const target = await User.findById(userId);
    if (!target) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    if (sellerApproved !== undefined && target.role !== 'seller') {
      return NextResponse.json({ error: 'Only seller accounts can be approved.' }, { status: 400 });
    }

    const updates = {};
    if (role !== undefined) updates.role = role;
    if (typeof isActive === 'boolean' && String(user._id) !== String(userId)) updates.isActive = isActive;
    if (typeof sellerApproved === 'boolean') updates.sellerApproved = sellerApproved;
    if (name !== undefined) updates.name = String(name).trim();
    if (email !== undefined) updates.email = String(email).trim().toLowerCase();
    if (phone !== undefined) updates.phone = String(phone).trim();
    const updatedUser = await User.findByIdAndUpdate(userId, updates, { new: true, runValidators: true });
    if (
      typeof sellerApproved === 'boolean'
      && target.role === 'seller'
      && updatedUser.sellerApproved !== target.sellerApproved
    ) {
      await notifyUsers([updatedUser._id], {
        type: 'seller_approval',
        title: updatedUser.sellerApproved ? 'Seller account approved' : 'Seller approval updated',
        message: updatedUser.sellerApproved
          ? 'Your seller account is approved. You can now publish products.'
          : 'Your seller account approval is pending. Contact support if you need help.',
        href: '/seller',
        dedupeKey: `seller-approval:${updatedUser._id}:${updatedUser.sellerApproved}:${updatedUser.updatedAt.getTime()}`,
      });
    }
    return NextResponse.json({ user: publicUser(updatedUser) });
  } catch (error) {
    console.error('Admin role update failed:', error);
    return NextResponse.json({ error: 'Unable to update user role.' }, { status: 500 });
  }
}
