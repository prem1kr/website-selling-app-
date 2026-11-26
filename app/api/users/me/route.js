import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, publicUser } from '../../../../lib/auth/session';

const editableFields = [
  'name', 'username', 'displayName', 'storeCategory', 'phone', 'country', 'language',
  'company', 'address', 'city', 'state', 'postalCode', 'website', 'bio',
];

export async function PATCH(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const body = await request.json();
    for (const field of editableFields) {
      if (body[field] !== undefined) user[field] = String(body[field]).trim();
    }
    await user.save();
    return NextResponse.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Profile update failed:', error);
    return NextResponse.json({ error: 'Unable to update the profile.' }, { status: 500 });
  }
}
