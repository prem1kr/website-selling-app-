'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBuyerDashboard } from '../../lib/features/buyer/buyerSlice';

export default function BuyerDashboard() {
  const dispatch = useDispatch();
  const { downloads, favorites, profile, dashboardStatus, dashboardError } = useSelector((state) => state.buyer);

  useEffect(() => {
    dispatch(fetchBuyerDashboard());
  }, [dispatch]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>YOUR LIBRARY</p><h1>Welcome back, {profile?.name||'Buyer'}</h1></div><Link className="primary-action" href="/buyer/marketplace">Browse marketplace</Link></header>
      {dashboardError&&<p className="empty-state" role="alert">{dashboardError}</p>}
      <section className="buyer-stats"><article><span>↓</span><div><p>Downloads</p><h2>{downloads.length}</h2></div></article><Link href="/buyer/purchases"><article><span>▣</span><div><p>Purchases</p><h2>{downloads.length}</h2></div></article></Link><Link href="/buyer/favorites"><article><span>♡</span><div><p>Favorites</p><h2>{favorites.length}</h2></div></article></Link></section>
      <section className="panel library-panel"><div className="panel-heading"><div><p>Purchased products</p><h2>My recent downloads</h2></div><Link href="/buyer/downloads">View all</Link></div>
        <div className="library-grid">{downloads.slice(0,3).map((order,i)=><article key={order.id}><div className={`library-preview preview-${i+1}`}>{order.productImage&&<img src={order.productImage} alt={`${order.product} preview`} />}<span>Purchased</span></div><div className="library-info"><p>Digital product</p><h3>{order.product}</h3>{order.downloadsEnabled===false?<span>Downloads are currently disabled.</span>:<div className="library-download-links">{order.download?.sourceFile&&<a href={`/api/orders/${order.id}/download`}>Download source</a>}{order.download?.appFile&&<a href={`/api/orders/${order.id}/download?type=app`}>Download app</a>}{!order.download?.sourceFile&&!order.download?.appFile&&<span>Package unavailable</span>}</div>}</div></article>)}{dashboardStatus==='succeeded'&&downloads.length===0&&<p className="empty-state">Your paid downloads will appear here.</p>}</div>
      </section>
    </section>
  );
}
