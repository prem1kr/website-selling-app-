import test from 'node:test';
import assert from 'node:assert/strict';
import notificationsReducer, {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/features/notifications/notificationsSlice.js';

test('notification API results populate shared Redux state and unread badge count', () => {
  const notification = { id: 'notice-1', title: 'Update', message: 'New release', readAt: null };
  const state = notificationsReducer(undefined, fetchNotifications.fulfilled({
    notifications: [notification],
    unreadCount: 1,
  }));

  assert.equal(state.notifications[0].id, notification.id);
  assert.equal(state.unreadCount, 1);
  assert.equal(state.status, 'succeeded');
});

test('Redux read actions update notification state and unread counts', () => {
  const initial = notificationsReducer(undefined, fetchNotifications.fulfilled({
    notifications: [{ id: 'notice-1', readAt: null }],
    unreadCount: 1,
  }));
  const oneRead = notificationsReducer(initial, markNotificationRead.fulfilled({
    notificationId: 'notice-1',
    unreadCount: 0,
  }));
  const allRead = notificationsReducer(oneRead, markAllNotificationsRead.fulfilled({ unreadCount: 0 }));

  assert.ok(oneRead.notifications[0].readAt);
  assert.equal(oneRead.unreadCount, 0);
  assert.equal(allRead.unreadCount, 0);
});
