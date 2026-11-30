import { NextResponse } from 'next/server';
import { getCurrentUser } from '../../../../../lib/auth/session';

const COLOR_FIELDS = ['background', 'surface', 'text', 'accent'];
const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function serializePreferences(preferences) {
  return {
    mode: preferences.mode,
    background: preferences.background,
    surface: preferences.surface,
    text: preferences.text,
    accent: preferences.accent,
  };
}

export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    return NextResponse.json({
      data: {
        userId: String(user._id),
        themePreferences: serializePreferences(user.themePreferences),
      },
    });
  } catch (error) {
    console.error('Theme preferences lookup failed:', error);
    return NextResponse.json({ error: 'Unable to load theme preferences.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const body = await request.json();
    const preferences = body.themePreferences;
    if (!preferences || !['light', 'dark'].includes(preferences.mode)) {
      return NextResponse.json({ error: 'Choose a valid light or dark mode.' }, { status: 400 });
    }
    if (COLOR_FIELDS.some((field) => typeof preferences[field] !== 'string' || !COLOR_PATTERN.test(preferences[field]))) {
      return NextResponse.json({ error: 'All theme colors must be valid six-digit hex colors.' }, { status: 400 });
    }

    user.themePreferences = {
      mode: preferences.mode,
      background: preferences.background,
      surface: preferences.surface,
      text: preferences.text,
      accent: preferences.accent,
    };
    await user.save();

    return NextResponse.json({
      data: {
        userId: String(user._id),
        themePreferences: serializePreferences(user.themePreferences),
      },
    });
  } catch (error) {
    console.error('Theme preferences update failed:', error);
    return NextResponse.json({ error: 'Unable to save theme preferences.' }, { status: 500 });
  }
}
