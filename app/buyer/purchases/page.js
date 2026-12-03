'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import {
  closeBuyerReview,
  fetchBuyerPurchases,
  openBuyerReview,
  setBuyerReviewField,
  setListFilterField,
  submitBuyerReview,
} from '../../../lib/features/buyer/buyerSlice';
import { formatCurrency, formatCurrencyGroups, groupAmountsByCurrency } from '../../../lib/currency';

export default function BuyerPurchases() {
  const dispatch = useDispatch();
  const { orders, reviews, purchasesStatus, purchasesError, listFilters, reviewUi } = useSelector((state) => state.buyer);
  const { editingOrderId, rating, text: reviewText, saving: savingReview } = reviewUi;
  const editingOrder = orders.find((order) => order.id === editingOrderId);
  const filter = listFilters.purchases;

  useEffect(() => {
    dispatch(fetchBuyerPurchases());
  }, [dispatch]);

  const paidOrders=orders.filter(order=>order.status==='paid');
  const totalSpent=groupAmountsByCurrency(paidOrders);
  const reviewsByOrder=new Map(reviews.map(review=>[review.orderId,review]));

  function openReview(order) {
    dispatch(openBuyerReview({ orderId: order.id }));
  }

  async function submitReview(event) {
    event.preventDefault();
    if(!editingOrder)return;
    dispatch(submitBuyerReview({ orderId: editingOrder.id, rating, text: reviewText }));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ORDER HISTORY</p><h1>Purchases</h1></div></header>
      <section className="buyer-stats purchase-stats"><article><span>▣</span><div><p>Total purchases</p><h2>{paidOrders.length}</h2></div></article><article><span>Σ</span><div><p>Total spent</p><h2>{formatCurrencyGroups(totalSpent)||formatCurrency(0)}</h2></div></article><article><span>↗</span><div><p>Latest purchase</p><h2>{paidOrders[0]?formatCurrency(paidOrders[0].amount,paidOrders[0].currency):'—'}</h2></div></article></section>
      {purchasesError&&<p className="empty-state" role="alert">{purchasesError}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search purchases..." rowSelector=".buyer-purchase-row" searchLabel="Search purchases" options={["Paid","Pending","Failed"]} optionLabel="All purchases" query={filter.query} filter={filter.filter} refreshKey={`${purchasesStatus}:${orders.length}`} onQueryChange={(value) => dispatch(setListFilterField({ list: 'purchases', field: 'query', value }))} onFilterChange={(value) => dispatch(setListFilterField({ list: 'purchases', field: 'filter', value }))} />
        <div className="buyer-purchase-head"><span>Product</span><span>Seller</span><span>Order date</span><span>Amount</span><span>Status</span><span>Review</span></div>
        {orders.map((order,i)=>{
          const review=reviewsByOrder.get(order.id);
          return <div className="buyer-purchase-row" key={order.id}><span className="product-name"><span className={`table-thumb buyer-purchase-thumb preview-${(i%3)+1}`}>{order.productImage&&<img src={order.productImage} alt={`${order.product} preview`} />}</span><b>{order.product}<small>#{order.id.slice(-8).toUpperCase()}</small></b></span><span>Marketplace seller</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><strong>{formatCurrency(order.amount,order.currency)}</strong><span className={order.status==='paid'?'status':order.status==='failed'?'status suspended':'status review'}>{order.status}</span><span>{order.status==='paid'?<button className="review-action" onClick={()=>openReview(order)}>{review?`★ ${review.rating} · ${review.status==='Hidden'?'Hidden · Edit':'Edit'}`:'Write review'}</button>:'—'}</span></div>;
        })}
        {purchasesStatus==='loading'&&<p className="empty-state">Loading purchases…</p>}
        {!purchasesError&&purchasesStatus==='succeeded'&&orders.length===0&&<p className="empty-state">No purchases yet.</p>}
      </section>
      {editingOrder&&<div className="modal-backdrop"><form className="edit-modal review-modal" onSubmit={submitReview} role="dialog" aria-modal="true" aria-labelledby="buyer-review-title"><div className="edit-modal-header"><div><p>VERIFIED PURCHASE</p><h2 id="buyer-review-title">Review {editingOrder.product}</h2></div><button type="button" onClick={()=>dispatch(closeBuyerReview())} aria-label="Close review form">×</button></div><label>Rating<select value={rating} onChange={event=>dispatch(setBuyerReviewField({ field: 'rating', value: event.target.value }))}><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Good</option><option value="3">★★★☆☆ — Average</option><option value="2">★★☆☆☆ — Poor</option><option value="1">★☆☆☆☆ — Very poor</option></select></label><label>Your review<textarea value={reviewText} onChange={event=>dispatch(setBuyerReviewField({ field: 'text', value: event.target.value }))} minLength={10} maxLength={2000} required placeholder="Share your experience (at least 10 characters)." /></label><p className="review-form-note">{reviewsByOrder.get(editingOrder.id)?.status==='Hidden'?'This review is hidden by an administrator. Editing it will not republish it.':'Your review will appear publicly right away. You can edit it later from Purchases.'}</p>{purchasesError&&<p className="empty-state" role="alert">{purchasesError}</p>}<div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>dispatch(closeBuyerReview())}>Cancel</button><button type="submit" className="primary-action" disabled={savingReview}>{savingReview?'Saving…':reviewsByOrder.has(editingOrder.id)?'Save changes':'Publish review'}</button></div></form></div>}
    </section>
  );
}
