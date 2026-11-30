'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function BuyerDashboard() {
  const [orders,setOrders]=useState([]);
  const [favorites,setFavorites]=useState([]);
  const [profile,setProfile]=useState(null);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([fetch('/api/orders?downloads=1'),fetch('/api/favorites'),fetch('/api/auth/me')])
      .then(async([ordersResponse,favoritesResponse,profileResponse])=>{
        const ordersResult=await ordersResponse.json();
        const favoritesResult=await favoritesResponse.json();
        const profileResult=await profileResponse.json();
        if(!ordersResponse.ok)throw new Error(ordersResult.error||'Unable to load purchases.');
        if(!favoritesResponse.ok)throw new Error(favoritesResult.error||'Unable to load favorites.');
        if(!profileResponse.ok)throw new Error(profileResult.error||'Unable to load profile.');
        setOrders(ordersResult.data);
        setFavorites(favoritesResult.data);
        setProfile(profileResult.user);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load buyer dashboard.'));
  },[]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>YOUR LIBRARY</p><h1>Welcome back, {profile?.name||'Buyer'}</h1></div><Link className="primary-action" href="/buyer/marketplace">Browse marketplace</Link></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="buyer-stats"><article><span>↓</span><div><p>Downloads</p><h2>{orders.length}</h2></div></article><Link href="/buyer/purchases"><article><span>▣</span><div><p>Purchases</p><h2>{orders.length}</h2></div></article></Link><Link href="/buyer/favorites"><article><span>♡</span><div><p>Favorites</p><h2>{favorites.length}</h2></div></article></Link></section>
      <section className="panel library-panel"><div className="panel-heading"><div><p>Purchased products</p><h2>My recent downloads</h2></div><Link href="/buyer/downloads">View all</Link></div>
        <div className="library-grid">{orders.slice(0,3).map((order,i)=><article key={order.id}><div className={`library-preview preview-${i+1}`}>{order.productImage&&<img src={order.productImage} alt={`${order.product} preview`} />}<span>Purchased</span></div><div className="library-info"><p>Digital product</p><h3>{order.product}</h3>{order.download?.sourceFile?<a href={`/api/orders/${order.id}/download`}>Download source</a>:<span>Package unavailable</span>}</div></article>)}{orders.length===0&&<p className="empty-state">Your paid downloads will appear here.</p>}</div>
      </section>
    </section>
  );
}
