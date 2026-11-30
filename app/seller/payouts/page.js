'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function SellerPayouts() {
  const [data,setData]=useState(null);
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/seller/overview')
      .then(async response=>{
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||'Unable to load seller payment activity.');
        setData(result.data);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load seller payment activity.'));
  },[]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>FINANCES</p><h1>Payouts</h1></div><Link className="secondary-action" href="/seller/profile?tab=payment">Payment settings</Link></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="payout-overview">
        <article className="payout-balance"><p>Payout availability</p><h2>Not enabled</h2><span>Seller transfers are unavailable until Stripe Connect is configured.</span><button className="primary-action" type="button" disabled title="Stripe Connect is not configured.">Request payout</button></article>
        <article className="panel payout-stat"><p>Pending payments</p><h2>{data?currency.format(data.pendingPayments.amount):'—'}</h2><span>{data?`${data.pendingPayments.sales} checkout${data.pendingPayments.sales===1?'':'s'} awaiting payment`:'Loading payment activity'}</span></article>
        <article className="panel payout-stat"><p>Lifetime paid sales</p><h2>{data?currency.format(data.revenue):'—'}</h2><span>{data?`${data.sales} completed customer purchase${data.sales===1?'':'s'} · gross`:'Loading payment activity'}</span></article>
      </section>
      <section className="panel seller-table-panel"><div className="panel-heading"><div><p>PAYMENT ACTIVITY</p><h2>Recent paid sales</h2></div><Link href="/seller/orders">View all orders</Link></div>
        <div className="payout-head"><span>Sale date</span><span>Product</span><span>Amount</span><span>Status</span></div>
        {data?.recentPaidOrders.map(order=><div className="payout-row" key={order.id}><span>{new Date(order.createdAt).toLocaleDateString()}</span><span>{order.product}</span><strong>{currency.format(order.amount)}</strong><span className="status">Paid</span></div>)}
        {data&&data.recentPaidOrders.length===0&&<p className="empty-state">No paid sales have been recorded yet.</p>}
        {!data&&!error&&<p className="empty-state">Loading payment activity…</p>}
      </section>
    </section>
  );
}
