import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../lib/db/mongoose';
import { getCurrentUser } from '../../../lib/auth/session';
import Notification from '../../../lib/db/models/Notification';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in to view notifications.' }, { status: 401 });

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: user._id }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ userId: user._id, readAt: null }),
    ]);
    return NextResponse.json({
      data: {
        unreadCount,
        notifications: notifications.map((notification) => ({
          id: String(notification._id),
          type: notification.type,
          title: notification.title,
          message: notification.message,
          href: notification.href,
          readAt: notification.readAt,
          createdAt: notification.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error('Notifications load failed:', error);
    return NextResponse.json({ error: 'Unable to load notifications.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in to update notifications.' }, { status: 401 });

    const body = await request.json();
    if (body.markAll === true) {
      await Notification.updateMany(
        { userId: user._id, readAt: null },
        { $set: { readAt: new Date() } },
      );
    } else {
      if (!mongoose.Types.ObjectId.isValid(body.notificationId)) {
        return NextResponse.json({ error: 'A valid notification is required.' }, { status: 400 });
      }
      const notification = await Notification.findOneAndUpdate(
        { _id: body.notificationId, userId: user._id, readAt: null },
        { $set: { readAt: new Date() } },
        { new: true },
      ).select('_id readAt').lean();
      if (!notification) {
        const exists = await Notification.exists({ _id: body.notificationId, userId: user._id });
        if (!exists) return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
      }
    }

    const unreadCount = await Notification.countDocuments({ userId: user._id, readAt: null });
    return NextResponse.json({ data: { unreadCount } });
  } catch (error) {
    console.error('Notification update failed:', error);
    return NextResponse.json({ error: 'Unable to update notifications.' }, { status: 500 });
  }
}
