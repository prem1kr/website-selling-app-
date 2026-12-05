'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchBuyerDownloads, setListFilterField } from '../../../lib/features/buyer/buyerSlice';

export default function BuyerDownloads() {
  const dispatch = useDispatch();
  const { downloads: orders, downloadsStatus, downloadsError, listFilters } = useSelector((state) => state.buyer);
  const filter = listFilters.downloads;

  useEffect(() => {
    dispatch(fetchBuyerDownloads());
  }, [dispatch]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>YOUR FILES</p><h1>Downloads</h1></div></header>
      <FilterToolbar placeholder="Search downloads..." rowSelector=".download-card" searchLabel="Search downloads" options={["Dashboard","E-commerce","UI Kit","Portfolio"]} optionLabel="All files" query={filter.query} filter={filter.filter} refreshKey={`${downloadsStatus}:${orders.length}`} onQueryChange={(value) => dispatch(setListFilterField({ list: 'downloads', field: 'query', value }))} onFilterChange={(value) => dispatch(setListFilterField({ list: 'downloads', field: 'filter', value }))} />
      {downloadsError&&<p className="empty-state" role="alert">{downloadsError}</p>}
      <section className="download-grid">
        {orders.map((order,i)=><article className="panel download-card" key={order.id}><div className={`download-preview preview-${i+1}`}>{order.download?.productImage&&<img src={order.download.productImage} alt={`${order.product} preview`} />}<span className="preview-badge">Purchased</span></div><div className="download-info"><p>Product package</p><h2>{order.product}</h2><div><span>Digital product · {order.download?.fileSize||'Files'}</span><strong>Paid</strong></div>{order.downloadsEnabled===false?<p className="empty-state">Downloads are currently disabled by the administrator.</p>:<div className="download-actions">{order.download?.sourceFile&&<a className="primary-action" href={`/api/orders/${order.id}/download`}>↓ Download source</a>}{order.download?.readmeAvailable&&<a className="secondary-action" href={`/api/orders/${order.id}/download?type=readme`}>↓ Download README.md</a>}{order.download?.appFile&&<a className="secondary-action" href={`/api/orders/${order.id}/download?type=app`}>↓ Download app (APK/AAB)</a>}{!order.download?.sourceFile&&!order.download?.appFile&&!order.download?.readmeAvailable&&<button className="primary-action" disabled>Package unavailable</button>}</div>}</div></article>)}
        {downloadsStatus==='loading'&&<p className="empty-state">Loading downloads…</p>}
        {!downloadsError&&downloadsStatus==='succeeded'&&orders.length===0&&<p className="empty-state">No completed purchases to download yet.</p>}
      </section>
      <section className="panel download-notice"><span>i</span><div><strong>Need help opening a file?</strong><p>Use the README.md download for product setup instructions when the seller has provided one. APK and AAB files are Android app builds for compatible devices.</p></div></section>
    </section>
  );
}
