import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { endSession } from '../../../../lib/auth/session';

export async function POST(request) {
  try {
    await connectToDatabase();
    const response = NextResponse.json({ message: 'Signed out.' });
    return endSession(request, response);
  } catch (error) {
    console.error('Sign out failed:', error);
    return NextResponse.json({ error: 'Unable to sign out right now.' }, { status: 500 });
  }
}
