'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function BuyerPurchases() {
  const [orders,setOrders]=useState([]);
  const [reviews,setReviews]=useState([]);
  const [editingOrder,setEditingOrder]=useState(null);
  const [rating,setRating]=useState('5');
  const [reviewText,setReviewText]=useState('');
  const [savingReview,setSavingReview]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([fetch('/api/orders'),fetch('/api/reviews?scope=mine')])
      .then(async([ordersResponse,reviewsResponse])=>{
        const ordersResult=await ordersResponse.json();
        const reviewsResult=await reviewsResponse.json();
        if(!ordersResponse.ok)throw new Error(ordersResult.error||'Unable to load purchases.');
        if(!reviewsResponse.ok)throw new Error(reviewsResult.error||'Unable to load reviews.');
        setOrders(ordersResult.data);
        setReviews(reviewsResult.data);
      })
      .catch(loadError=>setError(loadError.message||'Unable to load purchases.'));
  },[]);

  const paidOrders=orders.filter(order=>order.status==='paid');
  const totalSpent=paidOrders.reduce((sum,order)=>sum+order.amount,0);
  const reviewsByOrder=new Map(reviews.map(review=>[review.orderId,review]));

  function openReview(order) {
    const existing=reviewsByOrder.get(order.id);
    setEditingOrder(order);
    setRating(String(existing?.rating||5));
    setReviewText(existing?.text||'');
    setError('');
  }

  async function submitReview(event) {
    event.preventDefault();
    if(!editingOrder)return;
    setSavingReview(true);
    setError('');
    try{
      const response=await fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:editingOrder.id,rating:Number(rating),text:reviewText})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save review.');
      setReviews(current=>[result.data,...current.filter(review=>review.orderId!==editingOrder.id)]);
      setEditingOrder(null);
    }catch(submitError){
      setError(submitError.message||'Unable to save review.');
    }finally{
      setSavingReview(false);
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>ORDER HISTORY</p><h1>Purchases</h1></div></header>
      <section className="buyer-stats purchase-stats"><article><span>▣</span><div><p>Total purchases</p><h2>{paidOrders.length}</h2></div></article><article><span>$</span><div><p>Total spent</p><h2>${totalSpent.toFixed(2)}</h2></div></article><article><span>↗</span><div><p>Latest purchase</p><h2>{paidOrders[0]?`$${paidOrders[0].amount.toFixed(2)}`:'—'}</h2></div></article></section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search purchases..." rowSelector=".buyer-purchase-row" searchLabel="Search purchases" options={["Paid","Pending","Failed"]} optionLabel="All purchases" />
        <div className="buyer-purchase-head"><span>Product</span><span>Seller</span><span>Order date</span><span>Amount</span><span>Status</span><span>Review</span></div>
        {orders.map((order,i)=>{
          const review=reviewsByOrder.get(order.id);
          return <div className="buyer-purchase-row" key={order.id}><span className="product-name"><span className={`table-thumb buyer-purchase-thumb preview-${(i%3)+1}`}>{order.productImage&&<img src={order.productImage} alt={`${order.product} preview`} />}</span><b>{order.product}<small>#{order.id.slice(-8).toUpperCase()}</small></b></span><span>Marketplace seller</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><strong>${order.amount.toFixed(2)}</strong><span className={order.status==='paid'?'status':order.status==='failed'?'status suspended':'status review'}>{order.status}</span><span>{order.status==='paid'?<button className="review-action" onClick={()=>openReview(order)}>{review?`★ ${review.rating} · ${review.status==='Hidden'?'Hidden · Edit':'Edit'}`:'Write review'}</button>:'—'}</span></div>;
        })}
        {!error&&orders.length===0&&<p className="empty-state">No purchases yet.</p>}
      </section>
      {editingOrder&&<div className="modal-backdrop"><form className="edit-modal review-modal" onSubmit={submitReview} role="dialog" aria-modal="true" aria-labelledby="buyer-review-title"><div className="edit-modal-header"><div><p>VERIFIED PURCHASE</p><h2 id="buyer-review-title">Review {editingOrder.product}</h2></div><button type="button" onClick={()=>setEditingOrder(null)} aria-label="Close review form">×</button></div><label>Rating<select value={rating} onChange={event=>setRating(event.target.value)}><option value="5">★★★★★ — Excellent</option><option value="4">★★★★☆ — Good</option><option value="3">★★★☆☆ — Average</option><option value="2">★★☆☆☆ — Poor</option><option value="1">★☆☆☆☆ — Very poor</option></select></label><label>Your review<textarea value={reviewText} onChange={event=>setReviewText(event.target.value)} minLength={10} maxLength={2000} required placeholder="Share your experience (at least 10 characters)." /></label><p className="review-form-note">{reviewsByOrder.get(editingOrder.id)?.status==='Hidden'?'This review is hidden by an administrator. Editing it will not republish it.':'Your review will appear publicly right away. You can edit it later from Purchases.'}</p>{error&&<p className="empty-state" role="alert">{error}</p>}<div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>setEditingOrder(null)}>Cancel</button><button type="submit" className="primary-action" disabled={savingReview}>{savingReview?'Saving…':reviewsByOrder.has(editingOrder.id)?'Save changes':'Publish review'}</button></div></form></div>}
    </section>
  );
}
