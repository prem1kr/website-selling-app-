'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchAdminOverview, fetchAdminSellers, setAdminFilterField, updateAdminSeller } from '../../../lib/features/admin/adminSlice';
import { formatCurrency, formatCurrencyGroups } from '../../../lib/currency';

export default function AdminSellers() {
  const dispatch = useDispatch();
  const { overview, overviewError, overviewStatus, sellers, sellersError, sellersFilter, sellersStatus, updatingSellerId } = useSelector((state) => state.admin);

  useEffect(() => {
    if (sellersStatus === 'idle') dispatch(fetchAdminSellers());
    if (overviewStatus === 'idle') dispatch(fetchAdminOverview());
  }, [dispatch, overviewStatus, sellersStatus]);

  const activeCount = sellers.filter((seller) => seller.isActive).length;
  const error = sellersError || overviewError;

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER MANAGEMENT</p><h1>Marketplace sellers</h1></div></header>
      <section className="metric-grid"><article><p>Total sellers</p><h2>{sellers.length}</h2><span>Registered seller accounts</span></article><article><p>Active</p><h2>{activeCount}</h2><span>Enabled accounts</span></article><article><p>Published products</p><h2>{overview?.products.statusCounts.Published ?? '—'}</h2><span>Available in the marketplace</span></article><article><p>Gross seller sales</p><h2>{formatCurrencyGroups(sellers.flatMap((seller) => seller.revenueByCurrency))||formatCurrency(0)}</h2><span>Based on paid product sales</span></article></section>
      {error && <p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar
          placeholder="Search sellers..."
          rowSelector=".admin-seller-row"
          searchLabel="Search sellers"
          options={['Active', 'Suspended']}
          optionLabel="All status"
          query={sellersFilter.query}
          filter={sellersFilter.filter}
          onQueryChange={(value) => dispatch(setAdminFilterField({ group: 'sellersFilter', field: 'query', value }))}
          onFilterChange={(value) => dispatch(setAdminFilterField({ group: 'sellersFilter', field: 'filter', value }))}
          refreshKey={sellers}
        />
        <div className="admin-seller-head"><span>Seller</span><span>Products</span><span>Sales</span><span>Revenue</span><span>Status</span><span>Actions</span></div>
        {sellers.map((seller) => <div className="admin-seller-row" key={seller.id}><span className="product-name"><i className="row-avatar">{seller.profileImage&&<img src={seller.profileImage} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}{seller.name?.[0]?.toUpperCase() || 'S'}</i><b>{seller.displayName || seller.name}<small>{seller.email}</small></b></span><span>{seller.count}</span><span>{seller.sales}</span><span>{formatCurrencyGroups(seller.revenueByCurrency)||formatCurrency(0)}</span><span className={!seller.sellerApproved ? 'status review' : seller.isActive ? 'status' : 'status suspended'}>{!seller.sellerApproved ? 'Approval pending' : seller.isActive ? 'Active' : 'Suspended'}</span><span className="row-actions">{!seller.sellerApproved&&<button disabled={updatingSellerId === seller.id} onClick={() => dispatch(updateAdminSeller({ sellerId: seller.id, sellerApproved: true }))}>{updatingSellerId === seller.id ? 'Saving…' : 'Approve'}</button>}<button className="delete-action" disabled={updatingSellerId === seller.id} onClick={() => dispatch(updateAdminSeller({ sellerId: seller.id, isActive: !seller.isActive }))}>{updatingSellerId === seller.id ? 'Saving…' : seller.isActive ? 'Suspend' : 'Activate'}</button></span></div>)}
        {sellersStatus === 'loading' && <p className="empty-state">Loading sellers…</p>}
        {sellersStatus === 'succeeded' && sellers.length === 0 && <p className="empty-state">No sellers have registered yet.</p>}
      </section>
    </section>
  );
}
