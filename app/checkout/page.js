'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../../components/BrandLogo';
import { formatCurrency } from '../../lib/currency';

let razorpayScriptPromise;

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = resolve;
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Unable to load Razorpay checkout. Check your connection and try again.'));
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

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
      await loadRazorpayCheckout();
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to start checkout.');
      const checkout = new window.Razorpay({
        key: result.keyId,
        amount: result.amount,
        currency: result.currency,
        name: 'codeVALT',
        description: result.productName,
        order_id: result.orderId,
        prefill: result.prefill,
        theme: { color: '#baff00' },
        modal: { ondismiss: () => setSubmitting(false) },
        handler: async (payment) => {
          try {
            const verificationResponse = await fetch('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payment),
            });
            const verification = await verificationResponse.json();
            if (!verificationResponse.ok) {
              throw new Error(verification.error || 'Unable to verify payment.');
            }
            window.location.assign(`/order/confirmed?razorpay_order_id=${encodeURIComponent(result.orderId)}`);
          } catch (verificationError) {
            setError(verificationError.message || 'Unable to verify payment.');
            setSubmitting(false);
          }
        },
      });
      checkout.on('payment.failed', (payment) => {
        setError(payment.error?.description || 'Payment failed. Please try again.');
        setSubmitting(false);
      });
      checkout.open();
    } catch (checkoutError) {
      setError(checkoutError.message || 'Unable to start checkout.');
      setSubmitting(false);
    }
  }

  return (
    <main className="checkout-shell">
      <header className="checkout-nav"><Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link><div className="checkout-steps"><span className="done">1 Cart</span><span className="active">2 Payment</span><span>3 Complete</span></div></header>
      <section className="checkout-layout">
        <div className="payment-panel">
          <p className="overline">SECURE CHECKOUT</p><h1>Complete your purchase</h1>
          {loading ? <p>Loading product…</p> : product ? <form onSubmit={submit}>
            <h2>{product.title}</h2>
            <p>Payment details are securely collected by Razorpay. codeVALT does not store your payment credentials.</p>
            {error&&<p className="auth-error" role="alert">{error}</p>}
            <button className="pay-button" type="submit" disabled={submitting}>{submitting?'Opening Razorpay…':`Continue to secure payment · ${formatCurrency(product.price, product.currency)}`}</button>
          </form> : <p className="auth-error" role="alert">{error}</p>}
          {!product&&<Link href="/marketplace">Return to marketplace</Link>}
        </div>
        <aside className="order-summary checkout-summary"><p>ORDER SUMMARY</p>{product&&<><div className="summary-product"><div className="summary-thumb preview-1"/><div><small>{product.title}</small><strong>Personal license</strong></div></div><div><span>Subtotal</span><strong>{formatCurrency(product.price, product.currency)}</strong></div><div className="summary-total"><span>Total</span><strong>{formatCurrency(product.price, product.currency)}</strong></div></>}<div className="checkout-assurance"><span>✓</span><p><strong>Secure Razorpay checkout</strong><br/>Your payment details are not stored by codeVALT.</p></div></aside>
      </section>
    </main>
  );
}
