'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SellerDashboard() {
  const [products,setProducts]=useState([]);
  const [orders,setOrders]=useState([]);
  const [profile,setProfile]=useState(null);
  const [overview,setOverview]=useState(null);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([fetch('/api/products?mine=1'),fetch('/api/orders'),fetch('/api/auth/me'),fetch('/api/seller/overview')])
      .then(async([productsResponse,ordersResponse,profileResponse,overviewResponse])=>{
        const productsResult=await productsResponse.json();
        const ordersResult=await ordersResponse.json();
        const profileResult=await profileResponse.json();
        const overviewResult=await overviewResponse.json();
        if(!productsResponse.ok)throw new Error(productsResult.error||'Unable to load seller products.');
        if(!ordersResponse.ok)throw new Error(ordersResult.error||'Unable to load seller orders.');
        if(!profileResponse.ok)throw new Error(profileResult.error||'Unable to load seller profile.');
        if(!overviewResponse.ok)throw new Error(overviewResult.error||'Unable to load seller sales overview.');
        setProducts(productsResult.data);
        setOrders(ordersResult.data);
        setProfile(profileResult.user);
        setOverview(overviewResult.data);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load dashboard.'));
  },[]);

  const topProducts=[...products].sort((a,b)=>b.sales-a.sales).slice(0,3);
  const monthly=overview?.monthly||[];
  const maxMonthlyRevenue=Math.max(...monthly.map(month=>month.amount),0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER STUDIO</p><h1>Good morning, {profile?.name||'Seller'}</h1></div><Link className="primary-action" href="/seller/add-product">＋ Add new product</Link></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="metric-grid">
        <article><p>Total revenue</p><h2>{overview?`$${overview.revenue.toFixed(2)}`:'—'}</h2><span>From paid orders</span></article>
        <article><p>Total sales</p><h2>{overview?overview.sales:'—'}</h2><span>Completed orders</span></article>
        <article><p>Products</p><h2>{products.length}</h2><span>{products.filter(product=>product.status==='Published').length} published</span></article>
        <article><p>Pending review</p><h2>{products.filter(product=>product.status==='Review').length}</h2><span>Awaiting approval</span></article>
      </section>
      <section className="dashboard-grid" id="products">
        <article className="panel revenue-panel"><div className="panel-heading"><div><p>Revenue</p><h2>Paid sales</h2></div><span>Monthly · last 12 months</span></div><div className="chart" role="img" aria-label="Monthly revenue from paid sales for the last 12 months"><div className="chart-lines"><span/><span/><span/><span/></div><div className="bars">{monthly.map(month=><i key={month.key} title={`${month.label}: $${month.amount.toFixed(2)} · ${month.sales} paid sales`} aria-label={`${month.label}: $${month.amount.toFixed(2)}, ${month.sales} paid sales`} style={{height:maxMonthlyRevenue?`${(month.amount/maxMonthlyRevenue)*82}%`:'0%'}}/> )}</div><div className="chart-months">{monthly.map(month=><span key={month.key}>{month.label}</span>)}</div></div></article>
        <article className="panel products-panel"><div className="panel-heading"><div><p>Top products</p><h2>Performance</h2></div></div>{topProducts.map(product=><div className="mini-product" key={product.id}><div className="mini-thumb">{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}</div><div><strong>{product.title}</strong><span>{product.sales} paid sales</span></div><b>${Number(product.revenue||0).toFixed(2)}</b></div>)}{topProducts.length===0&&<p className="empty-state">Add a product to get started.</p>}</article>
      </section>
      <section className="panel orders-panel" id="orders"><div className="panel-heading"><div><p>Recent sales</p><h2>Latest orders</h2></div><Link href="/seller/orders">View all</Link></div><div className="table-head"><span>Customer</span><span>Product</span><span>Amount</span><span>Status</span></div>{orders.slice(0,5).map(order=><div className="table-row" key={order.id}><span><i className="row-avatar">{order.buyer?.[0]||'B'}</i><b>{order.buyer||'Buyer'}</b></span><span>{order.product}</span><span>${order.amount.toFixed(2)}</span><span className={order.status==='paid'?'status':'status review'}>{order.status}</span></div>)}</section>
    </section>
  );
}
