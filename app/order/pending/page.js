import Link from 'next/link';

export default function OrderPending() {
  return (
    <main className="result-shell"><section className="order-result"><div className="result-icon pending">···</div><p className="overline">PAYMENT PENDING</p><h1>We’re confirming your payment.</h1><p>This can take a few minutes. Check your purchases for the latest order status.</p><div className="result-actions"><Link className="cart-button" href="/buyer/purchases">Check order status</Link><Link className="buy-button" href="/marketplace">Return to marketplace</Link></div></section></main>
  );
}
