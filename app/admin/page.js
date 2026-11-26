'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AdminDashboard() {
  const [products,setProducts]=useState([]);
  const [users,setUsers]=useState([]);
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([fetch('/api/products?mine=1'),fetch('/api/admin/users'),fetch('/api/orders')])
      .then(async([productsResponse,usersResponse,ordersResponse])=>{
        const productsResult=await productsResponse.json();
        const usersResult=await usersResponse.json();
        const ordersResult=await ordersResponse.json();
        if(!productsResponse.ok)throw new Error(productsResult.error||'Unable to load products.');
        if(!usersResponse.ok)throw new Error(usersResult.error||'Unable to load users.');
        if(!ordersResponse.ok)throw new Error(ordersResult.error||'Unable to load orders.');
        setProducts(productsResult.data);
        setUsers(usersResult.data);
        setOrders(ordersResult.data);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load admin dashboard.'));
  },[]);

  const pendingProducts=products.filter(product=>product.status==='Review');
  const grossVolume=orders.filter(order=>order.status==='paid').reduce((sum,order)=>sum+order.amount,0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ADMIN CONTROL</p><h1>Platform overview</h1></div><Link className="primary-action" href="/admin/products">＋ Review submissions</Link></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="metric-grid">
        <article><p>Gross volume</p><h2>${grossVolume.toFixed(2)}</h2><span>Paid Stripe orders</span></article><article><p>Active users</p><h2>{users.filter(user=>user.isActive).length}</h2><span>{users.length} accounts</span></article><article><p>Active sellers</p><h2>{users.filter(user=>user.role==='seller'&&user.isActive).length}</h2><span>Enabled accounts</span></article><article><p>Pending reviews</p><h2>{pendingProducts.length}</h2><span className="warning">Needs action</span></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel revenue-panel"><div className="panel-heading"><div><p>Platform growth</p><h2>Marketplace volume</h2></div><span>Paid orders</span></div><div className="chart"><div className="chart-lines"><span/><span/><span/><span/></div><div className="bars admin-bars">{[38,51,44,62,57,68,63,78,74,86,79,94].map((h,i)=><i key={i} style={{height:`${h}%`}}/> )}</div></div></article>
        <article className="panel category-panel"><div className="panel-heading"><div><p>Product catalog</p><h2>Status overview</h2></div></div>{[['Published',products.filter(product=>product.status==='Published').length],['In review',pendingProducts.length],['Drafts',products.filter(product=>product.status==='Draft').length],['Rejected',products.filter(product=>product.status==='Rejected').length]].map(([name,count])=><div className="category-row" key={name}><span>{name}</span><strong>{count}</strong></div>)}</article>
      </section>
      <section className="panel orders-panel"><div className="panel-heading"><div><p>Moderation queue</p><h2>Product submissions</h2></div><Link href="/admin/products">Manage all</Link></div><div className="table-head"><span>Product</span><span>Seller</span><span>Price</span><span>Status</span></div>{pendingProducts.slice(0,5).map((product)=><div className="table-row" key={product.id}><span><i className="row-avatar">{product.title[0]}</i><b>{product.title}</b></span><span>{product.seller}</span><span>${product.price}</span><span className="status review">{product.status}</span></div>)}{pendingProducts.length===0&&<p className="empty-state">No product submissions need review.</p>}</section>
    </section>
  );
}
