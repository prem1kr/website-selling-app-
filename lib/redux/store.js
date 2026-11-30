import { configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice';
import buyerReducer from '../features/buyer/buyerSlice';

export const makeStore = () => configureStore({
  reducer: {
    products: productsReducer,
    buyer: buyerReducer,
  },
});
