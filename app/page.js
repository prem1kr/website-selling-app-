'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import BrandLogo from '../components/BrandLogo';

const ROLE_HOME = {
  buyer: '/buyer',
  seller: '/seller',
  admin: '/admin',
};

export default function Home() {
  const router = useRouter();
  const [sessionStatus, setSessionStatus] = useState('checking');
  const [sessionError, setSessionError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to verify your account.');
        if (!active) return;

        const dashboard = ROLE_HOME[result.user?.role];
        if (dashboard) {
          router.replace(dashboard);
          return;
        }

        setSessionStatus('guest');
      })
      .catch((error) => {
        if (!active) return;
        setSessionError(error.message || 'Unable to verify your account.');
        setSessionStatus('error');
      });

    return () => {
      active = false;
    };
  }, [retry, router]);

  if (sessionStatus === 'checking') {
    return <main className="route-guard" aria-live="polite"><p>Checking your account…</p></main>;
  }

  return (
    <main className="home-page">
      {sessionStatus === 'error' && <p className="auth-error" role="alert">{sessionError} <button type="button" onClick={() => { setSessionError(''); setSessionStatus('checking'); setRetry((value) => value + 1); }}>Try again</button></p>}
      <header className="market-nav home-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Marketplace</Link><Link href="#roles">For creators</Link><Link href="#platform">Platform</Link></nav>
        <div className="nav-actions"><Link href="/signin">Sign in</Link><Link className="pill-dark" href="/signup">Start selling</Link></div>
      </header>

      <section className="home-hero">
        <p className="overline">THE DIGITAL GOODS MARKETPLACE</p>
        <h1>Great products deserve<br/><em>a great launch.</em></h1>
        <p>Buy polished websites and apps. Sell your source code. Manage every sale, buyer, and payout from one powerful platform.</p>
        <div className="home-actions"><Link className="primary-action" href="/marketplace">Explore products</Link><Link className="secondary-action" href="/signup">Become a seller</Link></div>
      </section>

      <section className="role-cards" id="roles">
        <Link href="/signin" className="role-card"><span>01</span><p>FOR BUYERS</p><h2>Discover & download</h2><b>Explore library →</b></Link>
        <Link href="/signup" className="role-card lime-card"><span>02</span><p>FOR SELLERS</p><h2>Publish & earn</h2><b>Open seller studio →</b></Link>
        <Link href="/admin" className="role-card dark-card"><span>03</span><p>FOR ADMINS</p><h2>Control & grow</h2><b>View command center →</b></Link>
      </section>

      <section className="platform-strip" id="platform"><p>ONE PLATFORM</p><h2>Products, payments, users, reviews, downloads, and payouts—connected.</h2></section>
    </main>
  );
}
