'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function SellerOrders() {
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/orders').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load orders.');
      setOrders(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load orders.'));
  },[]);

  const paidOrders=orders.filter(order=>order.status==='paid');
  const revenue=paidOrders.reduce((sum,order)=>sum+order.amount,0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>CUSTOMER ORDERS</p><h1>User purchases</h1></div></header>
      <section className="metric-grid order-metrics">
        <article><p>Total orders</p><h2>{orders.length}</h2><span>All order statuses</span></article>
        <article><p>Customers</p><h2>{new Set(paidOrders.map(order=>order.buyerEmail)).size}</h2><span>Completed purchases</span></article>
        <article><p>Revenue</p><h2>${revenue.toFixed(2)}</h2><span>Paid orders</span></article>
        <article><p>Pending</p><h2>{orders.filter(order=>order.status==='pending').length}</h2><span>Awaiting payment</span></article>
      </section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel seller-table-panel">
        <FilterToolbar placeholder="Search customer or product..." rowSelector=".purchase-table-row" searchLabel="Search orders" options={["paid","pending","failed"]} optionLabel="All orders" />
        <div className="purchase-table-head"><span>Customer</span><span>Product</span><span>Order ID</span><span>Date</span><span>Amount</span><span>Status</span></div>
        {orders.map(order=><div className="purchase-table-row" key={order.id}><span className="product-name"><i className="row-avatar">{order.buyer?.[0]||'B'}</i><b>{order.buyer||'Buyer'}<small>{order.buyerEmail}</small></b></span><span>{order.product}</span><span>#{order.id.slice(-8).toUpperCase()}</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><span><strong>${order.amount.toFixed(2)}</strong></span><span className={order.status==='paid'?'status':order.status==='failed'?'status suspended':'status review'}>{order.status}</span></div>)}
        {!error&&orders.length===0&&<p className="empty-state">No product sales yet.</p>}
      </section>
    </section>
  );
}
