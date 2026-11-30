import { configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice';
import buyerReducer from '../features/buyer/buyerSlice';
import sellerReducer from '../features/seller/sellerSlice';

export const makeStore = () => configureStore({
  reducer: {
    products: productsReducer,
    buyer: buyerReducer,
    seller: sellerReducer,
  },
});
