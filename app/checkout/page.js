'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Checkout() {
  const [productId, setProductId] = useState('');
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('product');
    if (!id) {
      setError('Choose a product before checkout.');
      setLoading(false);
      return;
    }
    setProductId(id);
    fetch(`/api/products/${id}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load product.');
        setProduct(result.data);
      })
      .catch((loadError) => setError(loadError.message || 'Unable to load product.'))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to start checkout.');
      window.location.assign(result.url);
    } catch (checkoutError) {
      setError(checkoutError.message || 'Unable to start checkout.');
      setSubmitting(false);
    }
  }

  return (
    <main className="checkout-shell">
      <header className="checkout-nav"><Link className="logo" href="/"><span>V</span> VENDO</Link><div className="checkout-steps"><span className="done">1 Cart</span><span className="active">2 Payment</span><span>3 Complete</span></div></header>
      <section className="checkout-layout">
        <div className="payment-panel">
          <p className="overline">SECURE CHECKOUT</p><h1>Complete your purchase</h1>
          {loading ? <p>Loading product…</p> : product ? <form onSubmit={submit}>
            <h2>{product.title}</h2>
            <p>Payment details are securely collected by Stripe. Vendo does not store your card number or security code.</p>
            {error&&<p className="auth-error" role="alert">{error}</p>}
            <button className="pay-button" type="submit" disabled={submitting}>{submitting?'Connecting to Stripe…':`Continue to secure payment · $${Number(product.price).toFixed(2)}`}</button>
          </form> : <p className="auth-error" role="alert">{error}</p>}
          {!product&&<Link href="/marketplace">Return to marketplace</Link>}
        </div>
        <aside className="order-summary checkout-summary"><p>ORDER SUMMARY</p>{product&&<><div className="summary-product"><div className="summary-thumb preview-1"/><div><small>{product.title}</small><strong>Personal license</strong></div></div><div><span>Subtotal</span><strong>${Number(product.price).toFixed(2)}</strong></div><div><span>Tax</span><strong>Calculated at checkout</strong></div><div className="summary-total"><span>Total</span><strong>${Number(product.price).toFixed(2)}</strong></div></>}<div className="checkout-assurance"><span>✓</span><p><strong>Secure Stripe checkout</strong><br/>Your payment details are not stored by Vendo.</p></div></aside>
      </section>
    </main>
  );
}
