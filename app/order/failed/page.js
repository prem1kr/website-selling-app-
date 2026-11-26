'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function OrderFailed() {
  const [productId, setProductId] = useState('');

  useEffect(() => {
    setProductId(new URLSearchParams(window.location.search).get('product') || '');
  }, []);

  return (
    <main className="result-shell">
      <section className="order-result">
        <div className="result-icon failed">×</div>
        <p className="overline">CHECKOUT CANCELED</p>
        <h1>Your payment was not completed.</h1>
        <p>No order was charged. You can try checkout again or return to the marketplace.</p>
        <div className="result-actions">
          {productId && <Link className="buy-button" href={`/checkout?product=${encodeURIComponent(productId)}`}>Try checkout again</Link>}
          <Link className="cart-button" href="/marketplace">Return to marketplace</Link>
        </div>
      </section>
    </main>
  );
}
