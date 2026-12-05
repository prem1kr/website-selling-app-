'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import BrandLogo from '../../components/BrandLogo';
import { convertToInr, formatCurrency } from '../../lib/currency';
import { setBuyerCart, setBuyerCartError } from '../../lib/features/buyer/buyerSlice';
import {
  addBuyerCartProductId,
  readBuyerCartProductIds,
  removeBuyerCartProductId,
} from '../../lib/features/buyer/cartStorage';

export default function Cart() {
  const dispatch = useDispatch();
  const cartProductIds = useSelector((state) => state.buyer.cartProductIds);
  const [cartEntries, setCartEntries] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      setLoading(true);
      setError('');
      try {
        const productId = new URLSearchParams(window.location.search).get('product');
        let productIds = readBuyerCartProductIds();
        if (productId && !productIds.includes(productId)) {
          productIds = addBuyerCartProductId(productId);
        }
        dispatch(setBuyerCart(productIds));
        if (productId) window.history.replaceState(null, '', '/cart');

        const entries = await Promise.all(productIds.map(async (id) => {
          try {
            const response = await fetch(`/api/products/${encodeURIComponent(id)}`);
            const result = await response.json();
            if (!response.ok) return { id, error: result.error || 'Unable to load this product.' };
            if (result.data.status !== 'Published') return { id, error: 'This product is no longer available.' };
            return { id, product: result.data };
          } catch (loadError) {
            return { id, error: loadError.message || 'Unable to load this product.' };
          }
        }));
        if (!cancelled) setCartEntries(entries);
      } catch (loadError) {
        const message = loadError.message || 'Unable to load your cart.';
        if (!cancelled) setError(message);
        dispatch(setBuyerCartError(message));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCart();
    return () => { cancelled = true; };
  }, [dispatch]);

  function removeFromCart(productId) {
    try {
      const productIds = removeBuyerCartProductId(productId);
      dispatch(setBuyerCart(productIds));
      setCartEntries((current) => current.filter((entry) => entry.id !== productId));
      setError('');
    } catch (removeError) {
      setError(removeError.message || 'Unable to remove this product from your cart.');
    }
  }

  const products = cartEntries.flatMap((entry) => (entry.product ? [entry.product] : []));
  const subtotal = products.reduce((sum, product) => sum + convertToInr(product.price, product.currency), 0);

  return (
    <main className="checkout-shell">
      <header className="checkout-nav"><Link className="logo" href="/buyer" aria-label="codeVALT home"><BrandLogo /></Link><div><Link href="/buyer/marketplace">Continue shopping</Link><Link className="avatar small-avatar" href="/buyer">Account</Link></div></header>
      <section className="cart-layout">
        <div>
          <p className="overline">YOUR CART</p><h1>Shopping cart <em>{cartProductIds.length} {cartProductIds.length === 1 ? 'item' : 'items'}</em></h1>
          {loading && <p className="empty-state">Loading your cart…</p>}
          {!loading && error && <p className="auth-error" role="alert">{error}</p>}
          {!loading && !error && cartProductIds.length === 0 && <div className="empty-state"><p>Your cart is empty.</p><Link href="/marketplace">Browse the marketplace</Link></div>}
          {!error && cartEntries.map((entry, index) => entry.product
            ? <article className="cart-item" key={entry.id}>
              <div className={`cart-preview preview-${index + 1}`}>{entry.product.productImage&&<img src={entry.product.productImage} alt={`${entry.product.title} preview`} />}<span>{entry.product.category}</span></div>
              <div className="cart-product"><p>{entry.product.category} · {entry.product.seller || 'codeVALT seller'}</p><h2>{entry.product.title}</h2><small>Digital product · Lifetime updates</small><div className="cart-item-actions"><Link className="cart-item-checkout" href={`/checkout?product=${entry.product.id}`}>Checkout item</Link><button type="button" onClick={() => removeFromCart(entry.id)}>Remove</button></div></div>
              <strong>{formatCurrency(entry.product.price, entry.product.currency)}</strong>
            </article>
            : <article className="cart-item cart-item-unavailable" key={entry.id}><div><strong>Product unavailable</strong><p role="alert">{entry.error}</p></div><button type="button" onClick={() => removeFromCart(entry.id)}>Remove</button></article>)}
          {products.length > 0 && <div className="cart-guarantee"><span>✓</span><div><strong>Secure purchase</strong><p>Checkout each digital product separately for instant access after payment.</p></div></div>}
        </div>
        {cartProductIds.length > 0 && <aside className="order-summary"><p>ORDER SUMMARY</p><h2>{cartProductIds.length} {cartProductIds.length === 1 ? 'product' : 'products'}</h2><div><span>Available items subtotal</span><strong>{formatCurrency(subtotal, 'INR')}</strong></div><p className="cart-checkout-note">Complete checkout separately for each item using its checkout button.</p><Link className="secondary-action" href="/marketplace">Continue shopping</Link></aside>}
      </section>
    </main>
  );
}
