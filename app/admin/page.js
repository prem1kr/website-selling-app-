'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { formatCurrency, formatCurrencyGroups } from '../../lib/currency';
import {
  fetchAdminOverview,
  updateAdminSubmission,
} from '../../lib/features/admin/adminSlice';

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { overview, overviewError, overviewStatus, updatingSubmissionId } = useSelector((state) => state.admin);

  useEffect(() => {
    if (overviewStatus === 'idle') dispatch(fetchAdminOverview());
  }, [dispatch, overviewStatus]);

  const monthly = overview?.revenue.monthly || [];
  const chartCurrency = overview?.revenue.grossVolumeByCurrency?.find((item) => item.currency === 'INR')?.currency
    || overview?.revenue.grossVolumeByCurrency?.[0]?.currency
    || 'INR';
  const monthlyVolume = monthly.map((month) => ({
    ...month,
    amount: month.amountsByCurrency.find((item) => item.currency === chartCurrency)?.amount || 0,
  }));
  const maxMonthlyVolume = Math.max(...monthlyVolume.map((month) => month.amount), 0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ADMIN CONTROL</p><h1>Platform overview</h1></div><div className="admin-overview-actions"><Link className="secondary-action" href="/admin/products">Review submissions</Link><Link className="primary-action" href="/admin/products/add">＋ Add product</Link></div></header>
      {overviewError && <p className="empty-state" role="alert">{overviewError}</p>}
      <section className="metric-grid">
        <article><p>Gross volume</p><h2>{overview ? (formatCurrencyGroups(overview.revenue.grossVolumeByCurrency) || formatCurrency(0)) : '—'}</h2><span>Paid orders · all time</span></article><article><p>Active users</p><h2>{overview ? overview.users.active : '—'}</h2><span>{overview ? `${overview.users.total} accounts` : 'Loading accounts'}</span></article><article><p>Active sellers</p><h2>{overview ? overview.users.activeSellers : '—'}</h2><span>Enabled accounts</span></article><article><p>Pending reviews</p><h2>{overview ? overview.products.pendingReviewCount : '—'}</h2><span className="warning">Needs action</span></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel revenue-panel"><div className="panel-heading"><div><p>Platform growth</p><h2>Marketplace volume</h2></div><span>Paid order revenue · {chartCurrency} · last 12 months</span></div><div className="admin-volume-chart" role="img" aria-label={`Monthly ${chartCurrency} revenue from paid orders for the last 12 months`}>{monthlyVolume.map((month) => <div className="admin-volume-column" key={month.key} title={`${month.label}: ${formatCurrency(month.amount, chartCurrency)} · ${month.orders} paid orders`}><i style={{ height: maxMonthlyVolume ? `${(month.amount / maxMonthlyVolume) * 82}%` : '0%' }} /><span>{month.label}</span></div>)}</div></article>
        <article className="panel category-panel"><div className="panel-heading"><div><p>Product catalog</p><h2>Status overview</h2></div></div>{[['Published', 'Published'], ['In review', 'Review'], ['Drafts', 'Draft'], ['Rejected', 'Rejected']].map(([name, status]) => <div className="category-row" key={status}><span>{name}</span><strong>{overview?.products.statusCounts[status] ?? '—'}</strong></div>)}</article>
      </section>
      <section className="panel orders-panel"><div className="panel-heading"><div><p>Moderation queue</p><h2>Product submissions</h2></div><Link href="/admin/products">Manage all</Link></div><div className="table-head submission-head"><span>Product</span><span>Seller</span><span>Price</span><span>Status</span><span>Review</span></div>{overview?.products.submissions.map((product) => <div className="table-row submission-row" key={product.id}><span><i className="row-avatar">{product.title[0]}</i><b>{product.title}</b></span><span>{product.seller}</span><span>{formatCurrency(product.price, product.currency)}</span><span className="status review">{product.status}</span><span className="submission-actions"><button disabled={updatingSubmissionId === product.id} onClick={() => dispatch(updateAdminSubmission({ product, status: 'Published' }))}>Approve</button><button className="reject" disabled={updatingSubmissionId === product.id} onClick={() => dispatch(updateAdminSubmission({ product, status: 'Rejected' }))}>Reject</button></span></div>)}{overview && overview.products.submissions.length === 0 && <p className="empty-state">No product submissions need review.</p>}{!overview && !overviewError && <p className="empty-state">Loading product submissions…</p>}</section>
    </section>
  );
}
