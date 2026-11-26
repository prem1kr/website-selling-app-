import { createSlice } from '@reduxjs/toolkit';
import { products as initialProducts } from '../../store';

const productsSlice = createSlice({
  name: 'products',
  initialState: initialProducts,
  reducers: {
    addProduct(state, action) {
      const nextId = state.reduce((highestId, product) => Math.max(highestId, product.id), 0) + 1;
      state.push({ ...action.payload, id: nextId });
    },
    updateProduct(state, action) {
      const index = state.findIndex((product) => product.id === action.payload.id);
      if (index !== -1) {
        state[index] = { ...state[index], ...action.payload };
      }
    },
    deleteProduct(state, action) {
      return state.filter((product) => product.id !== action.payload);
    },
  },
});

export const { addProduct, updateProduct, deleteProduct } = productsSlice.actions;
export default productsSlice.reducer;
