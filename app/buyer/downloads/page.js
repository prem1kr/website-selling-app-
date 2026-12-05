'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchBuyerDownloads, setListFilterField } from '../../../lib/features/buyer/buyerSlice';

export default function BuyerDownloads() {
  const dispatch = useDispatch();
  const [freeApks, setFreeApks] = useState([]);
  const [apkError, setApkError] = useState('');
  const [apkStatus, setApkStatus] = useState('loading');
  const { downloads: orders, downloadsStatus, downloadsError, listFilters } = useSelector((state) => state.buyer);
  const filter = listFilters.downloads;

  useEffect(() => {
    dispatch(fetchBuyerDownloads());
  }, [dispatch]);

  useEffect(() => {
    let active = true;
    fetch('/api/products?category=Mobile%20app', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load free APKs.');
        if (!Array.isArray(result.data)) throw new Error('The free APK list could not be loaded.');
        if (!active) return;
        setFreeApks(result.data.filter((product) => product.freeApkDownload));
        setApkStatus('succeeded');
      })
      .catch((error) => {
        if (!active) return;
        setApkError(error.message || 'Unable to load free APKs.');
        setApkStatus('failed');
      });
    return () => { active = false; };
  }, []);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>YOUR FILES</p><h1>Downloads</h1></div></header>
      {(freeApks.length > 0 || apkStatus === 'loading' || apkError) && <>
        <div className="panel-heading"><div><p>AVAILABLE TO EVERYONE</p><h2>Free Android APKs</h2></div></div>
        {apkError && <p className="empty-state" role="alert">{apkError}</p>}
        <section className="download-grid free-apk-download-grid">
          {freeApks.map((product, index) => <article className="panel download-card" key={product.id}>
            <div className={`download-preview preview-${index + 1}`}>{product.productImage && <img src={product.productImage} alt={`${product.title} preview`} />}<span className="preview-badge">Free APK</span></div>
            <div className="download-info"><p>{product.category}</p><h2>{product.title}</h2><p>{product.description}</p><div className="download-actions"><a className="primary-action" href={`/api/products/${product.id}/download`}>↓ Download APK</a></div></div>
          </article>)}
          {apkStatus === 'loading' && <p className="empty-state">Loading free APKs…</p>}
          {apkStatus === 'succeeded' && freeApks.length === 0 && !apkError && <p className="empty-state">No free APKs are available right now.</p>}
        </section>
        <section className="panel download-notice"><span>i</span><div><strong>Install on Android</strong><p>Only install APKs you trust. Open the downloaded file on your Android device and follow the prompts. You may need to allow installs from your browser; this website cannot install apps automatically.</p></div></section>
      </>}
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
