import { combineReducers, configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice';
import buyerReducer from '../features/buyer/buyerSlice';
import sellerReducer from '../features/seller/sellerSlice';
import adminReducer from '../features/admin/adminSlice';
import notificationsReducer from '../features/notifications/notificationsSlice';
import authReducer, { logoutUser } from '../features/auth/authSlice';

const appReducer = combineReducers({
  products: productsReducer,
  buyer: buyerReducer,
  seller: sellerReducer,
  admin: adminReducer,
  notifications: notificationsReducer,
  auth: authReducer,
});

function rootReducer(state, action) {
  if (logoutUser.fulfilled.match(action)) state = undefined;
  return appReducer(state, action);
}

export const makeStore = () => configureStore({ reducer: rootReducer });
