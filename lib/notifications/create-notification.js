import Notification from '../db/models/Notification';
import User from '../db/models/User';

export async function notifyUsers(userIds, notification) {
  const recipients = [...new Set(userIds.map((id) => String(id)).filter(Boolean))];
  if (!recipients.length) return;

  const href = typeof notification.href === 'string' && notification.href.startsWith('/') && !notification.href.startsWith('//')
    ? notification.href
    : '/';
  const createdAt = new Date();
  try {
    await Notification.bulkWrite(
      recipients.map((userId) => ({
        updateOne: {
          filter: { userId, dedupeKey: notification.dedupeKey },
          update: {
            $setOnInsert: {
              userId,
              type: notification.type,
              title: notification.title,
              message: notification.message,
              href,
              dedupeKey: notification.dedupeKey,
              createdAt,
              updatedAt: createdAt,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  } catch (error) {
    console.error('In-app notification creation failed:', error);
  }
}

export async function notifyAdmins(notification) {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
    await notifyUsers(admins.map((admin) => admin._id), notification);
  } catch (error) {
    console.error('Administrator notification delivery failed:', error);
  }
}
