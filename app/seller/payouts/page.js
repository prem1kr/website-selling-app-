'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSellerOverview } from '../../../lib/features/seller/sellerSlice';
import { formatCurrency, formatCurrencyGroups } from '../../../lib/currency';
import requestJson from '../../../lib/redux/requestJson';

export default function SellerPayouts() {
  const dispatch = useDispatch();
  const { overview: data, overviewStatus, overviewError } = useSelector((state) => state.seller);
  const [payoutData, setPayoutData] = useState(null);
  const [payoutError, setPayoutError] = useState('');
  const [payoutNotice, setPayoutNotice] = useState('');
  const [payoutBusyId, setPayoutBusyId] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(true);

  const loadPayouts = useCallback(async () => {
    setPayoutLoading(true);
    setPayoutError('');
    try {
      const result = await requestJson('/api/seller/payouts');
      setPayoutData(result.data);
    } catch (error) {
      setPayoutError(error.message);
    } finally {
      setPayoutLoading(false);
    }
  }, []);

  useEffect(() => {
    dispatch(fetchSellerOverview());
    loadPayouts();
  }, [dispatch, loadPayouts]);

  async function requestPayout(sale) {
    setPayoutBusyId(sale.id);
    setPayoutError('');
    setPayoutNotice('');
    try {
      await requestJson('/api/seller/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: sale.id }),
      });
      setPayoutNotice('Payout request sent to the administrator for review.');
      await loadPayouts();
    } catch (error) {
      setPayoutError(error.message);
    } finally {
      setPayoutBusyId('');
    }
  }

  function salePayoutStatus(sale) {
    if (sale.payout?.status === 'needs_review') return 'Administrator review needed';
    if (sale.payout?.status === 'pending') return 'Transfer processing';
    if (sale.payout?.status === 'processed') return 'Transferred';
    if (sale.payout?.status === 'failed') return 'Transfer failed';
    if (sale.payoutStatus === 'requested') return 'Requested';
    if (sale.payoutStatus === 'available' && new Date(sale.payoutAvailableAt) > new Date()) {
      return `Available ${new Date(sale.payoutAvailableAt).toLocaleDateString()}`;
    }
    return sale.payoutStatus === 'available' ? 'Available' : sale.payoutStatus;
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>FINANCES</p><h1>Payouts</h1></div><Link className="secondary-action" href="/seller/profile?tab=payment">Payment settings</Link></header>
      {(overviewError || payoutError) && <p className="empty-state" role="alert">{payoutError || overviewError}</p>}
      {payoutNotice && <p className="profile-toast" role="status">{payoutNotice}</p>}
      <section className="payout-overview">
        <article className="payout-balance"><p>Available seller share</p><h2>{payoutData ? formatCurrency(payoutData.summary.availableBeforeFees) : '—'}</h2><span>{payoutData?.hasLinkedAccount ? 'Before Razorpay fees/tax · admin approval required' : 'Submit your Razorpay Route account in Payment settings and wait for verification'}</span><small>{payoutData ? `${payoutData.summary.availableSales} eligible sales · ${payoutData.payoutSchedule} schedule` : 'Loading payout details'}</small></article>
        <article className="panel payout-stat"><p>Pending payments</p><h2>{data?(formatCurrencyGroups(data.pendingPayments.amountsByCurrency)||formatCurrency(0)):'—'}</h2><span>{data?`${data.pendingPayments.sales} checkout${data.pendingPayments.sales===1?'':'s'} awaiting payment`:'Loading payment activity'}</span></article>
        <article className="panel payout-stat"><p>Lifetime paid sales</p><h2>{data?(formatCurrencyGroups(data.revenueByCurrency)||formatCurrency(0)):'—'}</h2><span>{data?`${data.sales} completed customer purchase${data.sales===1?'':'s'} · gross`:'Loading payment activity'}</span></article>
        <article className="panel payout-stat"><p>Waiting / requested</p><h2>{payoutData ? formatCurrency(payoutData.summary.waitingBeforeFees + payoutData.summary.inProgressBeforeFees) : '—'}</h2><span>{payoutData ? `${payoutData.summary.waitingSales} sales in payout schedule · fees/tax deducted at release` : 'Loading payout details'}</span></article>
      </section>
      <section className="panel seller-table-panel"><div className="panel-heading"><div><p>PAYMENT ACTIVITY</p><h2>Sales and settlement status</h2></div><Link href="/seller/orders">View all orders</Link></div>
        <div className="payout-head seller-payout-head"><span>Sale date</span><span>Product</span><span>Gross / commission</span><span>Estimated share</span><span>Payout status</span><span>Action</span></div>
        {payoutData?.sales.map((sale) => {
          const canRequest = payoutData.hasLinkedAccount
            && sale.payoutStatus === 'available'
            && new Date(sale.payoutAvailableAt) <= new Date();
          const canRetry = payoutData.hasLinkedAccount
            && sale.payoutStatus === 'failed'
            && sale.payout?.status === 'failed';
          return (
            <div className="payout-row seller-payout-row" key={sale.id}>
              <span>{new Date(sale.paidAt).toLocaleDateString()}</span>
              <span>{sale.productTitle}</span>
              <span>{formatCurrency(sale.grossAmount, sale.currency)}<small>Commission {formatCurrency(sale.commissionAmount, sale.currency)} ({sale.commissionRate}%)</small></span>
              <strong>{sale.payout?.amount !== null && sale.payout?.amount !== undefined
                ? formatCurrency(sale.payout.amount, sale.currency)
                : formatCurrency(sale.estimatedAmount, sale.currency)}<small>{sale.payout?.amount !== null && sale.payout?.amount !== undefined ? 'after fees/tax' : 'before fees/tax'}</small></strong>
              <span className={['processed', 'available'].includes(sale.payoutStatus) ? 'status' : ['failed', 'needs_review', 'reversed', 'partially_reversed'].includes(sale.payoutStatus) ? 'status suspended' : 'status review'}>{salePayoutStatus(sale)}</span>
              <span>
                {(canRequest || canRetry) && <button className="row-action" type="button" disabled={payoutBusyId === sale.id} onClick={() => requestPayout(sale)}>{payoutBusyId === sale.id ? 'Requesting…' : canRetry ? 'Request again' : 'Request payout'}</button>}
                {sale.payoutStatus === 'needs_review' && <small>Contact the administrator</small>}
                {sale.payout?.error && <small className="payout-row-error">{sale.payout.error}</small>}
              </span>
            </div>
          );
        })}
        {payoutData && payoutData.sales.length === 0 && <p className="empty-state">No eligible post-deployment sales are recorded yet.</p>}
        {(overviewStatus === 'loading' || payoutLoading) && <p className="empty-state">Loading payment activity…</p>}
      </section>
    </section>
  );
}
