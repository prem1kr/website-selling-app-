'use client';

import { Provider, useDispatch } from 'react-redux';
import { useEffect, useRef } from 'react';
import { makeStore } from '../lib/redux/store';
import { setBuyerCart, setBuyerCartError } from '../lib/features/buyer/buyerSlice';
import { BUYER_CART_STORAGE_KEY, readBuyerCartProductIds } from '../lib/features/buyer/cartStorage';
import ThemeProvider from '../components/ThemeProvider';

function BuyerCartInitializer() {
  const dispatch = useDispatch();

  useEffect(() => {
    function syncCart(event) {
      if (event && event.key !== BUYER_CART_STORAGE_KEY && event.key !== null) return;
      try {
        dispatch(setBuyerCart(readBuyerCartProductIds()));
      } catch (error) {
        dispatch(setBuyerCartError(error.message || 'Unable to load your saved cart.'));
      }
    }

    function handleStorage(event) {
      syncCart(event);
    }

    syncCart();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [dispatch]);

  return null;
}

export default function Providers({ children }) {
  const storeRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  return (
    <Provider store={storeRef.current}>
      <BuyerCartInitializer />
      <ThemeProvider>{children}</ThemeProvider>
    </Provider>
  );
}
