import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, publicUser } from '../../../../lib/auth/session';

const editableFields = [
  'name', 'username', 'displayName', 'storeCategory', 'phone', 'country', 'language',
  'company', 'address', 'city', 'state', 'postalCode', 'website', 'bio',
];

function isAllowedProfileImage(value) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName || value.length > 2048) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === 'res.cloudinary.com'
      && !url.port
      && !url.username
      && !url.password
      && !url.search
      && !url.hash
      && url.pathname.startsWith(`/${cloudName}/image/upload/`);
  } catch {
    return false;
  }
}

export async function PATCH(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const body = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'A profile update is required.' }, { status: 400 });
    }

    for (const field of editableFields) {
      if (body[field] !== undefined) user[field] = String(body[field]).trim();
    }
    if (body.profileImage !== undefined) {
      if (typeof body.profileImage !== 'string') {
        return NextResponse.json({ error: 'The profile image URL is invalid.' }, { status: 400 });
      }
      const profileImage = body.profileImage.trim();
      if (profileImage && !isAllowedProfileImage(profileImage)) {
        return NextResponse.json({ error: 'Upload a profile image through the configured Cloudinary account.' }, { status: 400 });
      }
      user.profileImage = profileImage;
    }

    await user.save();
    return NextResponse.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Profile update failed:', error);
    return NextResponse.json({ error: 'Unable to update the profile.' }, { status: 500 });
  }
}
