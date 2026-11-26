import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase from '../../../../lib/db/mongoose';
import Session from '../../../../lib/db/models/Session';
import User from '../../../../lib/db/models/User';
import { getCurrentUser, startSession } from '../../../../lib/auth/session';

export async function PATCH(request) {
  try {
    await connectToDatabase();
    const currentUser = await getCurrentUser(request);
    if (!currentUser) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const body = await request.json();
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json({ error: 'New password must be between 8 and 128 characters.' }, { status: 400 });
    }

    const user = await User.findById(currentUser._id).select('+passwordHash');
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    await Session.deleteMany({ userId: user._id });
    const response = NextResponse.json({ message: 'Password updated.' });
    return startSession(response, user._id);
  } catch (error) {
    console.error('Password update failed:', error);
    return NextResponse.json({ error: 'Unable to update password.' }, { status: 500 });
  }
}
