import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import requestJson from '../../redux/requestJson';

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  await requestJson('/api/auth/logout', { method: 'POST' });
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { logoutStatus: 'idle', logoutError: '' },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(logoutUser.pending, (state) => {
        state.logoutStatus = 'loading';
        state.logoutError = '';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.logoutStatus = 'succeeded';
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.logoutStatus = 'failed';
        state.logoutError = action.error.message || 'Unable to sign out right now.';
      });
  },
});

export default authSlice.reducer;
