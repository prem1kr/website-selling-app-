import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Notification from '../../../../lib/db/models/Notification';
import User from '../../../../lib/db/models/User';
import { normalizeNotificationAudiences } from '../../../../lib/notifications/ai-draft';

const AUDIENCE_HREFS = {
  buyer: '/buyer',
  seller: '/seller',
  admin: '/admin',
};

export async function POST(request) {
  try {
    await connectToDatabase();
    const admin = await getCurrentUser(request);
    if (!hasRole(admin, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: admin ? 403 : 401 });
    }

    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const audiences = normalizeNotificationAudiences(body.audiences);
    if (!title || title.length > 120 || !message || message.length > 300) {
      return NextResponse.json({ error: 'Enter a title (up to 120 characters) and message (up to 300 characters).' }, { status: 400 });
    }
    if (!audiences.length) {
      return NextResponse.json({ error: 'Select at least one recipient group.' }, { status: 400 });
    }

    const recipients = await User.find({ role: { $in: audiences }, isActive: true }).select('_id role').lean();
    if (!recipients.length) {
      return NextResponse.json({ error: 'There are no active users in the selected groups.' }, { status: 400 });
    }

    const announcementId = randomUUID();
    const createdAt = new Date();
    const notifications = recipients.map((recipient) => ({
      userId: recipient._id,
      type: 'announcement',
      title,
      message,
      href: AUDIENCE_HREFS[recipient.role],
      dedupeKey: `announcement:${announcementId}:${recipient._id}`,
      readAt: null,
      createdAt,
      updatedAt: createdAt,
    }));
    await Notification.insertMany(notifications, { ordered: true });

    return NextResponse.json({ data: { recipientCount: notifications.length } }, { status: 201 });
  } catch (error) {
    console.error('Admin announcement delivery failed:', error);
    return NextResponse.json({ error: 'Unable to send the announcement.' }, { status: 500 });
  }
}
