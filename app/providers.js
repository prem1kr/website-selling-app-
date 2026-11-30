'use client';

import { Provider } from 'react-redux';
import { useRef } from 'react';
import { makeStore } from '../lib/redux/store';
import ThemeProvider from '../components/ThemeProvider';

export default function Providers({ children }) {
  const storeRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  return <Provider store={storeRef.current}><ThemeProvider>{children}</ThemeProvider></Provider>;
}
