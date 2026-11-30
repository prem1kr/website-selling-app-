'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function BuyerDownloads() {
  const [orders,setOrders]=useState([]);
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/orders?downloads=1').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load downloads.');
      setOrders(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load downloads.'));
  },[]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>YOUR FILES</p><h1>Downloads</h1></div></header>
      <FilterToolbar placeholder="Search downloads..." rowSelector=".download-card" searchLabel="Search downloads" options={["Dashboard","E-commerce","UI Kit","Portfolio"]} optionLabel="All files" />
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="download-grid">
        {orders.map((order,i)=><article className="panel download-card" key={order.id}><div className={`download-preview preview-${i+1}`}>{order.download?.productImage&&<img src={order.download.productImage} alt={`${order.product} preview`} />}<span className="preview-badge">Purchased</span></div><div className="download-info"><p>Product package</p><h2>{order.product}</h2><div><span>ZIP · {order.download?.fileSize||'File'}</span><strong>Paid</strong></div>{order.download?.sourceFile?<a className="primary-action" href={`/api/orders/${order.id}/download`} download>↓ Download source</a>:<button className="primary-action" disabled>Package unavailable</button>}</div></article>)}
        {!error&&orders.length===0&&<p className="empty-state">No completed purchases to download yet.</p>}
      </section>
      <section className="panel download-notice"><span>i</span><div><strong>Need help opening a file?</strong><p>Download the complete ZIP package and follow the included setup instructions.</p></div></section>
    </section>
  );
}
