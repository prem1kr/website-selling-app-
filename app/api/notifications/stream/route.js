import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser } from '../../../../lib/auth/session';
import Notification from '../../../../lib/db/models/Notification';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function serializeNotification(notification) {
  return {
    id: String(notification._id),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    href: notification.href,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in to receive notifications.' }, { status: 401 });

    const userId = user._id;
    const encoder = new TextEncoder();
    let timer;
    let heartbeat;
    let closed = false;
    let lastSnapshot = '';
    let closeStream;
    let onAbort;

    const stream = new ReadableStream({
      start(controller) {
        const send = (payload) => {
          if (!closed) controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        const publish = async () => {
          if (closed) return;
          try {
            const [notifications, unreadCount] = await Promise.all([
              Notification.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
              Notification.countDocuments({ userId, readAt: null }),
            ]);
            const data = {
              notifications: notifications.map(serializeNotification),
              unreadCount,
            };
            const snapshot = JSON.stringify(data);
            if (snapshot !== lastSnapshot) {
              lastSnapshot = snapshot;
              send({ data });
            }
          } catch (error) {
            console.error('Notification stream refresh failed:', error);
            send({ error: 'Live notifications are temporarily unavailable.' });
          } finally {
            if (!closed) timer = setTimeout(publish, 3000);
          }
        };

        closeStream = () => {
          if (closed) return;
          closed = true;
          clearTimeout(timer);
          clearInterval(heartbeat);
          request.signal.removeEventListener('abort', onAbort);
          controller.close();
        };
        onAbort = () => closeStream();
        request.signal.addEventListener('abort', onAbort, { once: true });
        heartbeat = setInterval(() => {
          if (!closed) controller.enqueue(encoder.encode(': keep-alive\n\n'));
        }, 15000);
        publish();
      },
      cancel() {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        clearInterval(heartbeat);
        request.signal.removeEventListener('abort', onAbort);
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Notification stream failed:', error);
    return NextResponse.json({ error: 'Unable to start live notifications.' }, { status: 500 });
  }
}