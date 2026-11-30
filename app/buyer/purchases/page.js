'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function BuyerPurchases() {
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/orders').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load purchases.');
      setOrders(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load purchases.'));
  },[]);

  const paidOrders=orders.filter(order=>order.status==='paid');
  const totalSpent=paidOrders.reduce((sum,order)=>sum+order.amount,0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ORDER HISTORY</p><h1>Purchases</h1></div></header>
      <section className="buyer-stats purchase-stats"><article><span>▣</span><div><p>Total purchases</p><h2>{paidOrders.length}</h2></div></article><article><span>$</span><div><p>Total spent</p><h2>${totalSpent.toFixed(2)}</h2></div></article><article><span>↗</span><div><p>Latest purchase</p><h2>{paidOrders[0]?`$${paidOrders[0].amount.toFixed(2)}`:'—'}</h2></div></article></section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search purchases..." rowSelector=".buyer-purchase-row" searchLabel="Search purchases" options={["Paid","Pending","Failed"]} optionLabel="All purchases" />
        <div className="buyer-purchase-head"><span>Product</span><span>Seller</span><span>Order date</span><span>Amount</span><span>Status</span><span>Order</span></div>
        {orders.map((order,i)=><div className="buyer-purchase-row" key={order.id}><span className="product-name"><span className={`table-thumb buyer-purchase-thumb preview-${(i%3)+1}`}>{order.productImage&&<img src={order.productImage} alt={`${order.product} preview`} />}</span><b>{order.product}<small>#{order.id.slice(-8).toUpperCase()}</small></b></span><span>Marketplace seller</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><strong>${order.amount.toFixed(2)}</strong><span className={order.status==='paid'?'status':order.status==='failed'?'status suspended':'status review'}>{order.status}</span><span>Stripe</span></div>)}
        {!error&&orders.length===0&&<p className="empty-state">No purchases yet.</p>}
      </section>
    </section>
  );
}
