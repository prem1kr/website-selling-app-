'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationStreamFailed,
  notificationsReceived,
} from '../lib/features/notifications/notificationsSlice';
import './NotificationCenter.css';

function displayTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
}

export default function NotificationCenter() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { notifications, unreadCount, error, markStatus } = useSelector((state) => state.notifications);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') dispatch(fetchNotifications());
    }

    dispatch(fetchNotifications());
    const stream = new EventSource('/api/notifications/stream');
    stream.onmessage = (event) => {
      try {
        const result = JSON.parse(event.data);
        if (result.error) {
          dispatch(notificationStreamFailed());
          return;
        }
        dispatch(notificationsReceived(result.data));
      } catch {
        dispatch(notificationStreamFailed());
      }
    };
    stream.onerror = () => {
      dispatch(notificationStreamFailed());
      dispatch(fetchNotifications());
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);
    return () => {
      stream.close();
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenVisible);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') setIsOpen(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  function markAllRead() {
    dispatch(markAllNotificationsRead());
  }

  async function openNotification(notification) {
    if (!notification.readAt) await dispatch(markNotificationRead(notification.id));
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
        title="Notifications"
        onClick={() => {
          setIsOpen((open) => !open);
          dispatch(fetchNotifications());
        }}
      >
        <svg className="notification-bell" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {unreadCount > 0 && <span className="notification-count" aria-live="polite" aria-atomic="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>
      {isOpen && typeof document !== 'undefined' && createPortal(
        <div className="notification-modal-layer">
          <button className="notification-backdrop" type="button" aria-label="Close notifications" onClick={() => setIsOpen(false)} />
          <section className="notification-panel" role="dialog" aria-modal="true" aria-label="Notifications">
            <header>
              <div><strong>Notifications</strong><small>{unreadCount} unread</small></div>
              <div className="notification-panel-actions">
                <button type="button" disabled={!unreadCount || markStatus === 'loading'} onClick={markAllRead}>Mark all read</button>
                <button className="notification-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close notifications">×</button>
              </div>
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
        </div>,
        document.body,
      )}
    </div>
  );
}
