'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchAdminPayouts, setAdminFilterField } from '../../../lib/features/admin/adminSlice';
import { formatCurrency, formatCurrencyGroups } from '../../../lib/currency';
import requestJson from '../../../lib/redux/requestJson';

export default function AdminPayouts() {
  const dispatch = useDispatch();
  const { payouts: data, payoutsError: error, payoutsFilter, payoutsStatus } = useSelector((state) => state.admin);
  const [busyAction, setBusyAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [verificationResults, setVerificationResults] = useState({});

  useEffect(() => {
    if (payoutsStatus === 'idle') dispatch(fetchAdminPayouts());
  }, [dispatch, payoutsStatus]);

  async function verifyAccount(seller) {
    const actionId = `link-${seller.sellerId}`;
    setBusyAction(actionId);
    setActionError('');
    setActionNotice('');
    setVerificationResults((results) => ({
      ...results,
      [seller.sellerId]: { status: 'checking', message: 'Checking account with Razorpay…' },
    }));
    try {
      await requestJson('/api/admin/payouts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: seller.sellerId }),
      });
      setVerificationResults((results) => ({
        ...results,
        [seller.sellerId]: { status: 'success', message: 'Razorpay account verified and approved.' },
      }));
      setActionNotice(`Payout account verified and approved for ${seller.sellerName}.`);
      await dispatch(fetchAdminPayouts());
    } catch (requestError) {
      const message = requestError.message === 'Access Denied'
        ? 'Razorpay denied API access. Check the Render API credentials, Route access, and account mode.'
        : requestError.message;
      setVerificationResults((results) => ({
        ...results,
        [seller.sellerId]: { status: 'failed', message },
      }));
    } finally {
      setBusyAction('');
    }
  }

  async function approvePayout(payout) {
    if (!window.confirm(`Initiate a Razorpay Route transfer for ${formatCurrency(payout.estimatedAmount, payout.currency)} before gateway fees and tax?`)) return;
    setBusyAction(`payout-${payout.id}`);
    setActionError('');
    setActionNotice('');
    try {
      const result = await requestJson(`/api/admin/payouts/${payout.id}/approve`, { method: 'POST' });
      setActionNotice(`Transfer ${result.data.transferId} submitted. Razorpay status: ${result.data.status}.`);
      dispatch(fetchAdminPayouts());
    } catch (requestError) {
      setActionError(requestError.message);
      dispatch(fetchAdminPayouts());
    } finally {
      setBusyAction('');
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PAYOUT CONTROL</p><h1>Seller payouts</h1></div></header>
      <p className="admin-payout-notice">Commission and schedule apply to new sales. Seller transfers are estimated after commission; Razorpay fees and tax are deducted at release. Verify and approve each seller’s activated Route account before transfers. Live transfers require explicit enablement in Admin Settings.</p>
      {error && <p className="empty-state" role="alert">{error}</p>}
      {actionError && <p className="empty-state" role="alert">{actionError}</p>}
      {actionNotice && <p className="profile-toast" role="status">{actionNotice}</p>}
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
      <section className="panel management-table payout-admin-links">
        <div className="panel-heading"><div><p>RAZORPAY ROUTE</p><h2>Seller linked accounts</h2></div></div>
        <p className="admin-payout-notice">Create and activate each seller as a Linked Account in the Razorpay Dashboard first. Use the same email as the seller’s marketplace account. Razorpay requires a 24-hour cooling period after account creation. This app stores only the linked-account ID, not bank details.</p>
        <div className="admin-payout-account-head"><span>Seller</span><span>Verification / Route status</span><span>Linked account ID</span><span>Action</span></div>
        {data?.sellers.map((seller) => (
          <div className="admin-payout-account-row" key={seller.sellerId}>
            <span><b>{seller.sellerName}</b><small>{seller.email}</small></span>
            <span>
              {!seller.linkedAccountMasked
                ? 'Not submitted'
                : verificationResults[seller.sellerId]?.status === 'checking'
                  ? 'Verifying with Razorpay…'
                  : verificationResults[seller.sellerId]?.status === 'failed'
                    ? 'Verification failed'
                    : seller.linkedAccountApprovalStatus === 'approved'
                      ? `Verification successful · ${seller.linkedAccountStatus || 'activated'}`
                      : `Pending verification · ${seller.linkedAccountStatus || 'Route status unknown'}`}
              {verificationResults[seller.sellerId] && (
                <small
                  className={`account-verification-feedback ${verificationResults[seller.sellerId].status}`}
                  role={verificationResults[seller.sellerId].status === 'failed' ? 'alert' : 'status'}
                >
                  {verificationResults[seller.sellerId].message}
                </small>
              )}
            </span>
            <span>{seller.linkedAccountMasked || 'No account submitted'}</span>
            {seller.linkedAccountApprovalStatus === 'pending' && seller.linkedAccountMasked
              ? <button className="row-action" type="button" disabled={busyAction === `link-${seller.sellerId}`} onClick={() => verifyAccount(seller)}>{busyAction === `link-${seller.sellerId}` ? 'Verifying…' : verificationResults[seller.sellerId]?.status === 'failed' ? 'Retry verification' : 'Verify & approve'}</button>
              : <span>—</span>}
          </div>
        ))}
        {data && data.sellers.length === 0 && <p className="empty-state">No seller accounts are available to link.</p>}
      </section>
      <section className="panel management-table payout-admin-requests">
        <div className="panel-heading"><div><p>ADMIN REVIEW</p><h2>Seller payout requests</h2></div></div>
        <div className="admin-payout-request-head"><span>Seller / product</span><span>Gross</span><span>Commission</span><span>Estimated seller share</span><span>Status</span><span>Action</span></div>
        {data?.payouts.map((payout) => (
          <div className="admin-payout-request-row" key={payout.id}>
            <span><b>{payout.sellerName}</b><small>{payout.productTitle}</small></span>
            <span>{formatCurrency(payout.grossAmount, payout.currency)}</span>
            <span>{formatCurrency(payout.commissionAmount, payout.currency)} <small>({payout.commissionRate}%)</small></span>
            <span>{payout.amount === null ? formatCurrency(payout.estimatedAmount, payout.currency) : formatCurrency(payout.amount, payout.currency)}<small>{payout.amount === null ? 'before fees/tax' : `fees ${formatCurrency(payout.feeAmount || 0, payout.currency)} · tax ${formatCurrency(payout.taxAmount || 0, payout.currency)}`}</small></span>
            <span className={payout.status === 'processed' ? 'status' : ['failed', 'needs_review', 'reversed', 'partially_reversed'].includes(payout.status) ? 'status suspended' : 'status review'}>{payout.status}</span>
            <span>
              {payout.status === 'requested' && (
                <button
                  className="row-action"
                  type="button"
                  disabled={busyAction === `payout-${payout.id}`}
                  onClick={() => approvePayout(payout)}
                >
                  {busyAction === `payout-${payout.id}` ? 'Submitting…' : 'Approve & send'}
                </button>
              )}
              {payout.status === 'failed' && <small>Admin reconciliation required before retry</small>}
              {payout.status === 'needs_review' && <small>Check Razorpay before retrying</small>}
              {payout.status === 'pending' && <small>{payout.transferId || 'Transfer submitted'}</small>}
              {payout.error && <small className="payout-row-error">{payout.error}</small>}
            </span>
          </div>
        ))}
        {data && data.payouts.length === 0 && <p className="empty-state">No seller payout requests yet.</p>}
        {!data && !error && <p className="empty-state">Loading payout requests…</p>}
      </section>
    </section>
  );
}
