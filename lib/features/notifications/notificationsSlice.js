import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import requestJson from '../../redux/requestJson.js';

const initialState = {
  notifications: [],
  unreadCount: 0,
  status: 'idle',
  markStatus: 'idle',
  markingNotificationId: '',
  error: '',
};

export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async () => {
    const result = await requestJson('/api/notifications', { cache: 'no-store' });
    return result.data;
  },
  {
    condition: (_, { getState }) => getState().notifications.status !== 'loading',
  },
);

export const markAllNotificationsRead = createAsyncThunk(
  'notifications/markAllRead',
  async () => {
    const result = await requestJson('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    });
    return result.data;
  },
);

export const markNotificationRead = createAsyncThunk(
  'notifications/markRead',
  async (notificationId) => {
    const result = await requestJson('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId }),
    });
    return { notificationId, unreadCount: result.data.unreadCount };
  },
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    notificationsReceived(state, action) {
      state.notifications = action.payload.notifications;
      state.unreadCount = action.payload.unreadCount;
      state.status = 'succeeded';
      state.error = '';
    },
    notificationStreamFailed(state) {
      state.error = 'Live updates disconnected. Reconnecting…';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.notifications = action.payload.notifications;
        state.unreadCount = action.payload.unreadCount;
        state.error = '';
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        if (action.meta.condition) return;
        state.status = 'failed';
        state.error = action.error.message || 'Notifications are unavailable.';
      })
      .addCase(markAllNotificationsRead.pending, (state) => {
        state.markStatus = 'loading';
        state.error = '';
      })
      .addCase(markAllNotificationsRead.fulfilled, (state, action) => {
        const readAt = new Date().toISOString();
        state.notifications = state.notifications.map((notification) => ({
          ...notification,
          readAt: notification.readAt || readAt,
        }));
        state.unreadCount = action.payload.unreadCount;
        state.markStatus = 'succeeded';
        state.error = '';
      })
      .addCase(markAllNotificationsRead.rejected, (state, action) => {
        state.markStatus = 'failed';
        state.error = action.error.message || 'Unable to mark notifications as read.';
      })
      .addCase(markNotificationRead.pending, (state, action) => {
        state.markStatus = 'loading';
        state.markingNotificationId = action.meta.arg;
        state.error = '';
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const readAt = new Date().toISOString();
        state.notifications = state.notifications.map((notification) => (
          notification.id === action.payload.notificationId
            ? { ...notification, readAt: notification.readAt || readAt }
            : notification
        ));
        state.unreadCount = action.payload.unreadCount;
        state.markStatus = 'succeeded';
        state.markingNotificationId = '';
        state.error = '';
      })
      .addCase(markNotificationRead.rejected, (state, action) => {
        state.markStatus = 'failed';
        state.markingNotificationId = '';
        state.error = action.error.message || 'Unable to mark notification as read.';
      });
  },
});

export const { notificationsReceived, notificationStreamFailed } = notificationsSlice.actions;
export default notificationsSlice.reducer;
