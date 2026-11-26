'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const ROLE_HOME = {
  buyer: '/buyer',
  seller: '/seller',
  admin: '/admin',
};

export default function RouteGuard({ requiredRole, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState({ status: 'checking', error: '' });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: 'checking', error: '' });

    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 401) {
          router.replace('/signin');
          return;
        }
        if (!response.ok) throw new Error(result.error || 'Unable to verify your account.');
        if (!result.user) {
          router.replace('/signin');
          return;
        }
        if (result.user.role !== requiredRole) {
          router.replace(ROLE_HOME[result.user.role] || '/');
          return;
        }
        if (active) setState({ status: 'allowed', error: '' });
      })
      .catch((error) => {
        if (active) setState({ status: 'error', error: error.message || 'Unable to verify your account.' });
      });

    return () => {
      active = false;
    };
  }, [pathname, requiredRole, retry, router]);

  if (state.status === 'allowed') return children;
  if (state.status === 'error') {
    return <main className="route-guard" role="alert"><p>{state.error}</p><button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></main>;
  }
  return <main className="route-guard" aria-live="polite"><p>Checking your account…</p></main>;
}
