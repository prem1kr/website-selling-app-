'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import BrandLogo from '../components/BrandLogo';
import ProductPreview from '../components/ProductPreview';
import { formatCurrency } from '../lib/currency';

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
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [freeApkProducts, setFreeApkProducts] = useState([]);
  const [productsStatus, setProductsStatus] = useState('loading');
  const [productsError, setProductsError] = useState('');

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

  useEffect(() => {
    let active = true;

    fetch('/api/products', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load products.');
        if (!Array.isArray(result.data)) throw new Error('The product list could not be loaded.');
        if (!active) return;
        setFeaturedProducts(result.data.filter((product) => product.status === 'Published').slice(0, 4));
        setFreeApkProducts(result.data.filter((product) => product.freeApkDownload));
        setProductsStatus('succeeded');
      })
      .catch((error) => {
        if (!active) return;
        setProductsError(error.message || 'Unable to load products.');
        setProductsStatus('failed');
      });

    return () => {
      active = false;
    };
  }, []);

  if (sessionStatus === 'checking') {
    return <main className="route-guard" aria-live="polite"><p>Checking your account…</p></main>;
  }

  return (
    <main className="home-page">
      {sessionStatus === 'error' && <p className="auth-error" role="alert">{sessionError} <button type="button" onClick={() => { setSessionError(''); setSessionStatus('checking'); setRetry((value) => value + 1); }}>Try again</button></p>}
      <header className="market-nav home-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Marketplace</Link><Link href="/signin">For creators</Link><Link href="/about">About us</Link></nav>
        <div className="nav-actions"><Link href="/signin">Sign in</Link><Link className="pill-dark" href="/signup">Start selling</Link></div>
      </header>

      <section className="home-hero">
        <p className="overline">THE DIGITAL GOODS MARKETPLACE</p>
        <h1>Great products deserve<br/><em>a great launch.</em></h1>
        <p>Buy polished websites and apps. Sell your source code. Manage every sale, buyer, and payout from one powerful platform.</p>
        <div className="home-actions"><Link className="primary-action" href="/marketplace">Explore products</Link><Link className="secondary-action" href="/signup">Become a seller</Link></div>
      </section>

      <section className="home-featured">
        <div className="home-featured-heading"><div><p className="overline">MADE BY INDEPENDENT CREATORS</p><h2>Explore products</h2></div><Link href="/marketplace">View marketplace →</Link></div>
        {productsError && <p className="empty-state" role="alert">{productsError}</p>}
        <div className="product-grid home-product-grid">
          {productsStatus === 'loading' && <p className="empty-state">Loading products…</p>}
          {featuredProducts.map((product, index) => (
            <Link className="product-card" href={`/product/${product.id}`} key={product.id}>
              <ProductPreview product={product} className={`preview-${index + 1}`} />
              <div className="product-info"><p>{product.category}</p><h2>{product.title}</h2><div className="product-meta"><span>★ {Number(product.rating || 0).toFixed(1)}</span><span>{product.sales || 0} sales</span><strong>{formatCurrency(product.price, product.currency)}</strong></div></div>
            </Link>
          ))}
          {productsStatus === 'succeeded' && featuredProducts.length === 0 && <p className="empty-state">No published products yet. <Link href="/marketplace">Explore the marketplace</Link></p>}
        </div>
      </section>

      {freeApkProducts.length > 0 && <section className="home-featured free-apk-section">
        <div className="home-featured-heading"><div><p className="overline">ANDROID APPS</p><h2>Free APK downloads</h2></div><Link href="/marketplace">Explore marketplace →</Link></div>
        <div className="product-grid home-product-grid">
          {freeApkProducts.map((product, index) => (
            <article className="product-card free-apk-card" key={product.id}>
              <Link className="free-apk-card-link" href={`/product/${product.id}`}>
                <ProductPreview product={product} className={`preview-${index + 1}`} />
                <div className="product-info"><p>Free Android app</p><h2>{product.title}</h2><div className="product-meta"><span>{product.seller || 'codeVALT'}</span><strong>FREE</strong></div></div>
              </Link>
              <a className="free-apk-download" href={`/api/products/${product.id}/download`}>↓ Download APK</a>
            </article>
          ))}
        </div>
        <p className="apk-install-note">Only install APKs you trust. On Android, open the downloaded file and follow your device’s prompts; this website cannot install apps automatically.</p>
      </section>}

      <section className="role-cards" id="roles">
        <Link href="/signin" className="role-card"><span>01</span><p>FOR BUYERS</p><h2>Discover & download</h2><b>Explore library →</b></Link>
        <Link href="/signup" className="role-card lime-card"><span>02</span><p>FOR SELLERS</p><h2>Publish & earn</h2><b>Open seller studio →</b></Link>
        <Link href="/admin" className="role-card dark-card"><span>03</span><p>FOR ADMINS</p><h2>Control & grow</h2><b>View command center →</b></Link>
      </section>

      <section className="platform-strip" id="platform"><p>ONE PLATFORM</p><h2>Products, payments, users, reviews, downloads, and payouts—connected.</h2></section>
    </main>
  );
}
