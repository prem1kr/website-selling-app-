import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../lib/auth/session';
import {
  generateNotificationDraft,
  normalizeNotificationAudiences,
} from '../../../../../lib/notifications/ai-draft';

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const body = await request.json();
    const requestText = typeof body.request === 'string' ? body.request.trim().slice(0, 600) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
    const audiences = normalizeNotificationAudiences(body.audiences);
    if (!requestText && !title && !message) {
      return NextResponse.json({ error: 'Describe the announcement or enter text to rewrite.' }, { status: 400 });
    }
    if (!audiences.length) {
      return NextResponse.json({ error: 'Select at least one recipient group.' }, { status: 400 });
    }
    if (!process.env.MARKETPLACE_AI_API_URL || !process.env.MARKETPLACE_AI_API_KEY) {
      return NextResponse.json({ error: 'Gemini is not configured. Add the Gemini API key to the server environment.' }, { status: 503 });
    }

    const draft = await generateNotificationDraft({ request: requestText, title, message, audiences });
    return NextResponse.json({ draft });
  } catch (error) {
    console.error('Admin notification draft failed:', error);
    return NextResponse.json({ error: error.message || 'Unable to draft the notification.' }, { status: 502 });
  }
}
