'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import BrandLogo from '../../components/BrandLogo';
import { formatCurrency } from '../../lib/currency';

export default function Cart() {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const productId = new URLSearchParams(window.location.search).get('product');
    if (!productId) {
      setLoading(false);
      return;
    }

    fetch(`/api/products/${encodeURIComponent(productId)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load this product.');
        if (result.data.status !== 'Published') throw new Error('This product is unavailable.');
        setProduct(result.data);
      })
      .catch((loadError) => setError(loadError.message || 'Unable to load this product.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="checkout-shell">
      <header className="checkout-nav"><Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link><div><Link href="/marketplace">Continue shopping</Link><Link className="avatar small-avatar" href="/buyer">Account</Link></div></header>
      <section className="cart-layout">
        <div>
          <p className="overline">YOUR CART</p><h1>Shopping cart <em>{product ? '1 item' : '0 items'}</em></h1>
          {loading && <p className="empty-state">Loading your product…</p>}
          {!loading && error && <p className="auth-error" role="alert">{error}</p>}
          {!loading && !error && !product && <div className="empty-state"><p>Your cart is empty.</p><Link href="/marketplace">Browse the marketplace</Link></div>}
          {product && <article className="cart-item">
            <div className="cart-preview preview-1">{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}<span>{product.category}</span></div>
            <div className="cart-product"><p>{product.category} · {product.seller || 'codeVALT seller'}</p><h2>{product.title}</h2><small>Digital product · Lifetime updates</small></div>
            <strong>{formatCurrency(product.price, product.currency)}</strong>
          </article>}
          {product && <div className="cart-guarantee"><span>✓</span><div><strong>Secure purchase</strong><p>Instant access to your files after successful payment.</p></div></div>}
        </div>
        {product && <aside className="order-summary"><p>ORDER SUMMARY</p><h2>Payment details</h2><div><span>Subtotal</span><strong>{formatCurrency(product.price, product.currency)}</strong></div><div><span>Platform fee</span><strong>{formatCurrency(0, product.currency)}</strong></div><div className="summary-total"><span>Total</span><strong>{formatCurrency(product.price, product.currency)}</strong></div><Link className="buy-button" href={`/checkout?product=${product.id}`}>Proceed to checkout</Link><small>Secure and encrypted payment</small></aside>}
      </section>
    </main>
  );
}
