'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import './payments.css';
import { formatCurrency } from '../../../lib/currency';
import { toRefundPaise } from '../../../lib/payments';
import requestJson from '../../../lib/redux/requestJson';

function statusClass(status) {
  if (['processed', 'matched', 'refunded'].includes(status)) return 'status';
  if (['failed', 'needs_review', 'mismatch', 'error', 'refunded'].includes(status)) return 'status suspended';
  return 'status review';
}

export default function AdminPayments() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionFeedback, setActionFeedback] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [refundAmounts, setRefundAmounts] = useState({});
  const [refundReasons, setRefundReasons] = useState({});
  const [recoveryNotes, setRecoveryNotes] = useState({});

  async function loadPayments() {
    setLoading(true);
    setError('');
    try {
      const result = await requestJson('/api/admin/payments');
      setData(result.data);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load payment operations.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPayments();
  }, []);

  async function reconcile(order) {
    const actionId = `reconcile-${order.id}`;
    setBusyAction(actionId);
    setError('');
    setActionFeedback(null);
    try {
      const result = await requestJson('/api/admin/payments/reconcile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id }),
      });
      setActionFeedback({
        kind: result.data.status === 'matched' ? 'success' : 'warning',
        message: result.data.message || `Payment reconciliation: ${result.data.status}.`,
      });
      await loadPayments();
    } catch (requestError) {
      setActionFeedback({ kind: 'error', message: requestError.message });
      await loadPayments();
    } finally {
      setBusyAction('');
    }
  }

  async function createRefund(order) {
    setError('');
    const amount = refundAmounts[order.id] ?? order.refundableAmount;
    const reason = (refundReasons[order.id] || '').trim();
    const amountPaise = toRefundPaise(amount);
    if (!amountPaise || amountPaise > Math.round(order.refundableAmount * 100)) {
      setActionFeedback({
        kind: 'error',
        message: `Enter a refund amount from ₹1.00 up to ${formatCurrency(order.refundableAmount, order.currency)} with no more than two decimal places.`,
      });
      return;
    }
    if (!reason || reason.length > 256) {
      setActionFeedback({ kind: 'error', message: 'Enter a reason for the refund (1–256 characters).' });
      return;
    }
    const recoveryNote = ['processing', 'pending', 'processed', 'needs_review', 'reversed', 'partially_reversed'].includes(order.payoutStatus)
      ? ' The seller share may already have transferred and will require manual recovery review.'
      : '';
    if (!window.confirm(`Refund ${formatCurrency(amount, order.currency)} for ${order.productTitle}?${recoveryNote}`)) return;

    const actionId = `refund-${order.id}`;
    setBusyAction(actionId);
    setError('');
    setActionFeedback(null);
    try {
      const result = await requestJson('/api/admin/payments/refunds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, amount, reason }),
      });
      setActionFeedback({
        kind: ['failed', 'needs_review'].includes(result.data.status) ? 'warning' : 'success',
        message: `Refund ${result.data.refundId || result.data.id} is ${result.data.status}.`,
      });
      await loadPayments();
    } catch (requestError) {
      setActionFeedback({ kind: 'error', message: requestError.message });
      await loadPayments();
    } finally {
      setBusyAction('');
    }
  }

  async function retryRefund(refund) {
    if (!window.confirm('Retry this refund using its existing Razorpay idempotency key?')) return;
    setBusyAction(`retry-refund-${refund.id}`);
    setError('');
    setActionFeedback(null);
    try {
      const result = await requestJson(`/api/admin/payments/refunds/${refund.id}/retry`, { method: 'POST' });
      setActionFeedback({
        kind: ['failed', 'needs_review'].includes(result.data.status) ? 'warning' : 'success',
        message: `Refund ${result.data.refundId} is ${result.data.status}.`,
      });
      await loadPayments();
    } catch (requestError) {
      setActionFeedback({ kind: 'error', message: requestError.message });
      await loadPayments();
    } finally {
      setBusyAction('');
    }
  }

  async function markRecoveryReviewed(refund) {
    const notes = (recoveryNotes[refund.id] || '').trim();
    if (!notes) {
      setError('Enter the seller-recovery decision before marking it reviewed.');
      return;
    }
    setBusyAction(`recovery-${refund.id}`);
    setError('');
    setActionFeedback(null);
    try {
      await requestJson(`/api/admin/payments/refunds/${refund.id}/recovery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      setActionFeedback({ kind: 'success', message: 'Seller-recovery review recorded.' });
      await loadPayments();
    } catch (requestError) {
      setActionFeedback({ kind: 'error', message: requestError.message });
    } finally {
      setBusyAction('');
    }
  }

  async function retryPayout(payout) {
    if (!window.confirm('Check Razorpay transfer history and retry only if no transfer exists?')) return;
    setBusyAction(`retry-payout-${payout.id}`);
    setError('');
    setActionFeedback(null);
    try {
      await requestJson(`/api/admin/payouts/${payout.id}/retry`, { method: 'POST' });
      setActionFeedback({ kind: 'success', message: 'No matching transfer was found. The payout is queued for admin approval.' });
      await loadPayments();
    } catch (requestError) {
      setActionFeedback({ kind: 'error', message: requestError.message });
      await loadPayments();
    } finally {
      setBusyAction('');
    }
  }

  return (
    <section className="dashboard-main admin-payments">
      <header className="dashboard-header">
        <div><p>PAYMENT OPERATIONS</p><h1>Payments & refunds</h1></div>
        <button className="primary-action" type="button" onClick={loadPayments} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>
      {error && <p className="empty-state" role="alert">{error}</p>}
      {actionFeedback && (
        <p
          className={`payment-action-feedback ${actionFeedback.kind}`}
          role={actionFeedback.kind === 'error' ? 'alert' : 'status'}
          aria-live={actionFeedback.kind === 'error' ? 'assertive' : 'polite'}
        >
          {actionFeedback.message}
        </p>
      )}

      {data && (
        <>
          <section className="payment-operations-grid">
            <article className="panel payment-health-card">
              <p>RAZORPAY MODE</p>
              <strong className={data.razorpayMode === 'live' ? 'payment-live' : ''}>{data.razorpayMode}</strong>
              <small>Commission is collected into the primary Razorpay account.</small>
            </article>
            <article className="panel payment-health-card">
              <p>WEBHOOKS</p>
              <strong className={data.webhooks.configured ? 'payment-healthy' : 'payment-warning'}>
                {data.webhooks.configured ? 'Configured' : 'Secret missing'}
              </strong>
              <small>
                {data.webhooks.failedCount} failed · {data.webhooks.staleProcessingCount} stale
                {data.webhooks.latestEvent ? ` · Last: ${data.webhooks.latestEvent.type} (${data.webhooks.latestEvent.status}) at ${new Date(data.webhooks.latestEvent.receivedAt).toLocaleString()}` : ' · No events received'}
              </small>
            </article>
            <article className="panel payment-health-card">
              <p>SELLER PAYOUT ISSUES</p>
              <strong>{data.payouts.filter((payout) => ['failed', 'needs_review'].includes(payout.status)).length}</strong>
              <small>Failed or review-required payouts</small>
            </article>
          </section>

          {!data.paymentAlertsEnabled && (
            <p className="admin-payout-notice">Payment alerts are disabled in Admin Settings. The ledger and webhook status remain available.</p>
          )}

          <section className="panel management-table">
            <div className="panel-heading"><div><p>PAYMENT LEDGER</p><h2>Captured marketplace payments</h2></div></div>
            <div className="payment-ledger-head"><span>Buyer / product</span><span>Gross · commission</span><span>Refunds</span><span>Gateway status</span><span>Actions</span></div>
            {data.orders.map((order) => {
              const amount = refundAmounts[order.id] ?? order.refundableAmount;
              const canRefund = order.currency === 'INR' && order.refundableAmount > 0 && !['pending', 'needs_review'].includes(order.refundStatus);
              return (
                <article className="payment-ledger-row" key={order.id}>
                  <span><b>{order.buyerName}</b><small>{order.buyerEmail}</small><small>{order.productTitle}</small><small>{new Date(order.paidAt).toLocaleDateString()} · {order.paymentId}</small></span>
                  <span><b>{formatCurrency(order.amount, order.currency)}</b><small>Commission: {formatCurrency(order.commissionAmount || 0, order.currency)} ({order.commissionRate ?? 0}%)</small><small>Retained in platform account</small></span>
                  <span><strong>{formatCurrency(order.refundedAmount, order.currency)}</strong><small>Remaining: {formatCurrency(order.refundableAmount, order.currency)}</small><small className={statusClass(order.refundStatus)}>{order.refundStatus}</small></span>
                  <span>
                    <small>Payment: {order.reconciliationStatus}</small>
                    <small>Payout: {order.payoutStatus}</small>
                    <small>{order.reconciliationMessage || 'Not reconciled yet'}</small>
                    <button className="row-action" type="button" aria-label={`Reconcile payment for ${order.productTitle}`} aria-busy={busyAction === `reconcile-${order.id}`} disabled={busyAction === `reconcile-${order.id}`} onClick={() => reconcile(order)}>
                      {busyAction === `reconcile-${order.id}` ? 'Checking Razorpay…' : 'Reconcile'}
                    </button>
                  </span>
                  <span className="payment-action-cell">
                    {canRefund && (
                      <>
                        <label>Refund amount
                          <input type="number" min="1" max={order.refundableAmount} step="0.01" required inputMode="decimal" aria-label={`Refund amount for ${order.productTitle}`} value={amount} onChange={(event) => setRefundAmounts((current) => ({ ...current, [order.id]: event.target.value }))} />
                        </label>
                        <label>Reason
                          <input type="text" maxLength="256" required placeholder="Reason for refund" aria-label={`Reason for refund for ${order.productTitle}`} value={refundReasons[order.id] || ''} onChange={(event) => setRefundReasons((current) => ({ ...current, [order.id]: event.target.value }))} />
                        </label>
                        <button className="row-action" type="button" aria-busy={busyAction === `refund-${order.id}`} disabled={busyAction === `refund-${order.id}`} onClick={() => createRefund(order)}>
                          {busyAction === `refund-${order.id}` ? 'Submitting refund…' : 'Create refund'}
                        </button>
                      </>
                    )}
                    {!canRefund && order.refundableAmount > 0 && <small>{order.currency !== 'INR' ? 'Use the Razorpay Dashboard for this currency.' : 'Refund is already pending review.'}</small>}
                  </span>
                </article>
              );
            })}
            {!loading && data.orders.length === 0 && <p className="empty-state">No captured marketplace payments.</p>}
          </section>

          <section className="panel management-table payment-ledger-section">
            <div className="panel-heading"><div><p>REFUND LEDGER</p><h2>Refund requests & seller recovery</h2></div></div>
            <div className="payment-secondary-head"><span>Order / reason</span><span>Refund</span><span>Status</span><span>Seller recovery</span><span>Action</span></div>
            {data.refunds.map((refund) => (
              <div className="payment-secondary-row" key={refund.id}>
                <span><b>{refund.orderId.slice(-8).toUpperCase()}</b><small>{refund.reason}</small><small>{refund.paymentId}</small></span>
                <span>{formatCurrency(refund.amount, refund.currency)}</span>
                <span className={statusClass(refund.status)}>{refund.status}</span>
                <span className={refund.sellerRecoveryStatus === 'review_required' ? 'status review' : ''}>{refund.sellerRecoveryStatus}</span>
                <span className="payment-recovery-actions">
                  {refund.status === 'needs_review' && <button className="row-action" type="button" disabled={busyAction === `retry-refund-${refund.id}`} onClick={() => retryRefund(refund)}>{busyAction === `retry-refund-${refund.id}` ? 'Retrying…' : 'Safe retry'}</button>}
                  {refund.sellerRecoveryStatus === 'review_required' && refund.status === 'processed' && (
                    <>
                      <textarea maxLength="500" placeholder="Record the seller-recovery decision" value={recoveryNotes[refund.id] || ''} onChange={(event) => setRecoveryNotes((current) => ({ ...current, [refund.id]: event.target.value }))} />
                      <button className="row-action" type="button" disabled={busyAction === `recovery-${refund.id}`} onClick={() => markRecoveryReviewed(refund)}>{busyAction === `recovery-${refund.id}` ? 'Saving…' : 'Mark reviewed'}</button>
                    </>
                  )}
                  {refund.sellerRecoveryNotes && <small>{refund.sellerRecoveryNotes}</small>}
                  {refund.error && <small className="payout-row-error">{refund.error}</small>}
                  {refund.status !== 'needs_review' && refund.sellerRecoveryStatus !== 'review_required' ? '—' : null}
                </span>
              </div>
            ))}
            {!loading && data.refunds.length === 0 && <p className="empty-state">No refund requests yet.</p>}
          </section>

          <section className="panel management-table payment-ledger-section">
            <div className="panel-heading"><div><p>TRANSFER LEDGER</p><h2>Recent seller transfers</h2></div><Link className="row-action" href="/admin/payouts">Manage payouts</Link></div>
            <div className="payment-secondary-head"><span>Seller / product</span><span>Amount</span><span>Status</span><span>Attempts</span><span>Action</span></div>
            {data.payouts.map((payout) => (
              <div className="payment-secondary-row" key={payout.id}>
                <span><b>{payout.sellerName}</b><small>{payout.sellerEmail}</small><small>{payout.productTitle}</small><small>{payout.transferId || payout.error || 'No transfer ID'}</small></span>
                <span>{formatCurrency(payout.amount ?? payout.estimatedAmount, payout.currency)}</span>
                <span className={statusClass(payout.status)}>{payout.status}</span>
                <span>{payout.attempts || 0}</span>
                <span>{payout.status === 'failed' && !payout.transferId ? <button className="row-action" type="button" disabled={busyAction === `retry-payout-${payout.id}`} onClick={() => retryPayout(payout)}>{busyAction === `retry-payout-${payout.id}` ? 'Checking…' : 'Reconcile & retry'}</button> : payout.status === 'needs_review' ? 'Review Razorpay before any retry' : '—'}</span>
              </div>
            ))}
            {!loading && data.payouts.length === 0 && <p className="empty-state">No active or flagged transfers.</p>}
          </section>
        </>
      )}
      {!data && loading && <p className="empty-state">Loading payment operations…</p>}
    </section>
  );
}
