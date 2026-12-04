'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import requestJson from '../lib/redux/requestJson';
import './NotificationCenter.css';

function displayTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export default function NotificationCenter() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const result = await requestJson('/api/notifications');
      setNotifications(result.data.notifications);
      setUnreadCount(result.data.unreadCount);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Notifications are unavailable.');
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 30_000);
    return () => window.clearInterval(intervalId);
  }, [loadNotifications]);

  async function markAllRead() {
    setBusy(true);
    try {
      const result = await requestJson('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      setNotifications((current) => current.map((notification) => ({
        ...notification,
        readAt: notification.readAt || new Date().toISOString(),
      })));
      setUnreadCount(result.data.unreadCount);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to mark notifications as read.');
    } finally {
      setBusy(false);
    }
  }

  async function openNotification(notification) {
    if (!notification.readAt) {
      try {
        const result = await requestJson('/api/notifications', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notificationId: notification.id }),
        });
        setNotifications((current) => current.map((item) => (
          item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item
        )));
        setUnreadCount(result.data.unreadCount);
      } catch (requestError) {
        setError(requestError.message || 'Unable to mark notification as read.');
      }
    }
    setIsOpen(false);
    router.push(notification.href);
  }

  return (
    <div className="notification-center">
      <button
        className="notification-toggle"
        type="button"
        aria-expanded={isOpen}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg className="notification-bell" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        <span>Notifications</span>
        {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {isOpen && (
        <section className="notification-panel" aria-label="Notifications">
          <header>
            <div><strong>Notifications</strong><small>{unreadCount} unread</small></div>
            <button type="button" disabled={!unreadCount || busy} onClick={markAllRead}>Mark all read</button>
          </header>
          {error && <p className="notification-error" role="alert">{error}</p>}
          <div className="notification-list">
            {notifications.map((notification) => (
              <button
                className={`notification-item${notification.readAt ? '' : ' unread'}`}
                key={notification.id}
                type="button"
                onClick={() => openNotification(notification)}
              >
                <span className="notification-item-heading"><strong>{notification.title}</strong><time>{displayTime(notification.createdAt)}</time></span>
                <span className="notification-message">{notification.message}</span>
              </button>
            ))}
            {notifications.length === 0 && !error && <p className="notification-empty">You’re all caught up.</p>}
          </div>
        </section>
      )}
    </div>
  );
}
