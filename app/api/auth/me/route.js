import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, publicUser } from '../../../../lib/auth/session';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    return NextResponse.json({ user: user ? publicUser(user) : null });
  } catch (error) {
    console.error('Session lookup failed:', error);
    return NextResponse.json({ error: 'Unable to read the current session.' }, { status: 500 });
  }
}
