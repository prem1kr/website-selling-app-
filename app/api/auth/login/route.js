import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase from '../../../../lib/db/mongoose';
import User from '../../../../lib/db/models/User';
import { publicUser, startSession } from '../../../../lib/auth/session';

export async function POST(request) {
  const body = await request.json();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) {
    return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash)) || !user.isActive) {
      return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    }
    if (['buyer', 'seller'].includes(body.role) && user.role !== 'admin' && user.role !== body.role) {
      return NextResponse.json({ error: `This account is registered as a ${user.role}.` }, { status: 403 });
    }

    const response = NextResponse.json({ user: publicUser(user) });
    return startSession(response, user._id);
  } catch (error) {
    console.error('Sign in failed:', error);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}
