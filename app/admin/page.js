'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AdminDashboard() {
  const [overview,setOverview]=useState(null);
  const [error,setError]=useState('');
  const [updatingProductId,setUpdatingProductId]=useState('');

  useEffect(()=>{
    fetch('/api/admin/overview')
      .then(async response=>{
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||'Unable to load admin overview.');
        setOverview(result.data);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load admin overview.'));
  },[]);

  async function updateSubmission(product,status){
    setUpdatingProductId(product.id);
    setError('');
    try{
      const response=await fetch(`/api/products/${product.id}`,{
        method:'PATCH',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({status}),
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to update product submission.');
      setOverview(current=>{
        if(!current)return current;
        const statusCounts={...current.products.statusCounts};
        statusCounts.Review=Math.max(0,statusCounts.Review-1);
        statusCounts[status]+=1;
        return {
          ...current,
          products:{
            ...current.products,
            statusCounts,
            pendingReviewCount:Math.max(0,current.products.pendingReviewCount-1),
            submissions:current.products.submissions.filter(item=>item.id!==product.id),
          },
        };
      });
    }catch(updateError){
      setError(updateError.message||'Unable to update product submission.');
    }finally{
      setUpdatingProductId('');
    }
  }

  const monthly=overview?.revenue.monthly||[];
  const maxMonthlyVolume=Math.max(...monthly.map(month=>month.amount),0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ADMIN CONTROL</p><h1>Platform overview</h1></div><div className="admin-overview-actions"><Link className="secondary-action" href="/admin/products">Review submissions</Link><Link className="primary-action" href="/admin/products/add">＋ Add product</Link></div></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="metric-grid">
        <article><p>Gross volume</p><h2>{overview?`$${overview.revenue.grossVolume.toFixed(2)}`:'—'}</h2><span>Paid orders · all time</span></article><article><p>Active users</p><h2>{overview?overview.users.active:'—'}</h2><span>{overview?`${overview.users.total} accounts`:'Loading accounts'}</span></article><article><p>Active sellers</p><h2>{overview?overview.users.activeSellers:'—'}</h2><span>Enabled accounts</span></article><article><p>Pending reviews</p><h2>{overview?overview.products.pendingReviewCount:'—'}</h2><span className="warning">Needs action</span></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel revenue-panel"><div className="panel-heading"><div><p>Platform growth</p><h2>Marketplace volume</h2></div><span>Paid order revenue · last 12 months</span></div><div className="admin-volume-chart" role="img" aria-label="Monthly revenue from paid orders for the last 12 months">{monthly.map(month=><div className="admin-volume-column" key={month.key} title={`${month.label}: $${month.amount.toFixed(2)} · ${month.orders} paid orders`}><i style={{height:maxMonthlyVolume?`${(month.amount/maxMonthlyVolume)*82}%`:'0%'}}/><span>{month.label}</span></div>)}</div></article>
        <article className="panel category-panel"><div className="panel-heading"><div><p>Product catalog</p><h2>Status overview</h2></div></div>{[['Published','Published'],['In review','Review'],['Drafts','Draft'],['Rejected','Rejected']].map(([name,status])=><div className="category-row" key={status}><span>{name}</span><strong>{overview?.products.statusCounts[status]??'—'}</strong></div>)}</article>
      </section>
      <section className="panel orders-panel"><div className="panel-heading"><div><p>Moderation queue</p><h2>Product submissions</h2></div><Link href="/admin/products">Manage all</Link></div><div className="table-head submission-head"><span>Product</span><span>Seller</span><span>Price</span><span>Status</span><span>Review</span></div>{overview?.products.submissions.map(product=><div className="table-row submission-row" key={product.id}><span><i className="row-avatar">{product.title[0]}</i><b>{product.title}</b></span><span>{product.seller}</span><span>${product.price}</span><span className="status review">{product.status}</span><span className="submission-actions"><button disabled={updatingProductId===product.id} onClick={()=>updateSubmission(product,'Published')}>Approve</button><button className="reject" disabled={updatingProductId===product.id} onClick={()=>updateSubmission(product,'Rejected')}>Reject</button></span></div>)}{overview&&overview.products.submissions.length===0&&<p className="empty-state">No product submissions need review.</p>}{!overview&&!error&&<p className="empty-state">Loading product submissions…</p>}</section>
    </section>
  );
}
