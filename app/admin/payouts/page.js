'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchAdminPayouts, setAdminFilterField } from '../../../lib/features/admin/adminSlice';
import { formatCurrency, formatCurrencyGroups } from '../../../lib/currency';

export default function AdminPayouts() {
  const dispatch = useDispatch();
  const { payouts: data, payoutsError: error, payoutsFilter, payoutsStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    if (payoutsStatus === 'idle') dispatch(fetchAdminPayouts());
  }, [dispatch, payoutsStatus]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PAYOUT CONTROL</p><h1>Seller payment activity</h1></div></header>
      <p className="admin-payout-notice">Razorpay Route transfers are not configured. These figures show seller order activity; payouts cannot be requested, approved, or marked as transferred.</p>
      {error && <p className="empty-state" role="alert">{error}</p>}
      <section className="metric-grid">
        <article><p>Paid seller sales</p><h2>{data ? (formatCurrencyGroups(data.summary.paidSalesByCurrency) || formatCurrency(0)) : '—'}</h2><span>Gross · all time</span></article>
        <article><p>Pending checkout</p><h2>{data ? (formatCurrencyGroups(data.summary.pendingCheckoutByCurrency) || formatCurrency(0)) : '—'}</h2><span>{data ? `${data.summary.pendingOrders} unpaid orders` : 'Loading payment activity'}</span></article>
        <article><p>Completed orders</p><h2>{data ? data.summary.paidOrders : '—'}</h2><span>Seller orders marked paid</span></article>
        <article><p>Sellers with sales</p><h2>{data ? data.summary.sellersWithPaidSales : '—'}</h2><span>{data ? `${data.summary.activeSellerCount} active seller accounts` : 'Loading sellers'}</span></article>
      </section>
      <section className="panel management-table">
        <FilterToolbar
          placeholder="Search sellers..."
          rowSelector=".admin-payout-activity-row"
          searchLabel="Search sellers"
          optionLabel="All sellers"
          query={payoutsFilter.query}
          filter={payoutsFilter.filter}
          onQueryChange={(value) => dispatch(setAdminFilterField({ group: 'payoutsFilter', field: 'query', value }))}
          onFilterChange={(value) => dispatch(setAdminFilterField({ group: 'payoutsFilter', field: 'filter', value }))}
          refreshKey={data?.sellers.length}
        />
        <div className="admin-payout-activity-head"><span>Seller</span><span>Paid sales (gross)</span><span>Paid orders</span><span>Pending checkout</span><span>Account</span></div>
        {data?.sellers.map((seller) => <div className="admin-payout-activity-row" key={seller.sellerId}><span className="product-name"><i className="row-avatar">{seller.sellerName?.[0] || 'S'}</i><b>{seller.sellerName}<small>{seller.email}</small></b></span><strong>{formatCurrencyGroups(seller.paidSalesByCurrency)||formatCurrency(0)}</strong><span>{seller.paidOrders}</span><span>{formatCurrencyGroups(seller.pendingCheckoutByCurrency)||formatCurrency(0)} <small>({seller.pendingOrders})</small></span><span className={seller.isActive ? 'status' : 'status suspended'}>{seller.isActive ? 'Active' : 'Suspended'}</span></div>)}
        {data && data.sellers.length === 0 && <p className="empty-state">No seller orders have been recorded yet.</p>}
        {!data && !error && <p className="empty-state">Loading seller payment activity…</p>}
      </section>
    </section>
  );
}
