'use client';

import { useEffect, useState } from 'react';

export default function AdminReviews() {
  const [reviews,setReviews]=useState([]);
  const [error,setError]=useState('');
  const [savingId,setSavingId]=useState('');

  useEffect(()=>{
    fetch('/api/reviews?scope=admin').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load reviews.');
      setReviews(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load reviews.'));
  },[]);

  async function moderateReview(review,status) {
    setSavingId(review.id);
    setError('');
    try{
      const response=await fetch(`/api/reviews/${review.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to moderate review.');
      setReviews(current=>current.map(item=>item.id===review.id?{...item,status}:item));
    }catch(updateError){
      setError(updateError.message||'Unable to moderate review.');
    }finally{
      setSavingId('');
    }
  }

  async function removeReview(review) {
    if(!window.confirm('Remove this review permanently?'))return;
    setSavingId(review.id);
    setError('');
    try{
      const response=await fetch(`/api/reviews/${review.id}`,{method:'DELETE'});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to remove review.');
      setReviews(current=>current.filter(item=>item.id!==review.id));
    }catch(updateError){
      setError(updateError.message||'Unable to remove review.');
    }finally{
      setSavingId('');
    }
  }

  async function resolveFlag(review) {
    setSavingId(review.id);
    setError('');
    try{
      const response=await fetch(`/api/reviews/${review.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:review.status,clearFlag:true})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to resolve review flag.');
      setReviews(current=>current.map(item=>item.id===review.id?{...item,sellerFlag:false,sellerFlagReason:''}:item));
    }catch(updateError){
      setError(updateError.message||'Unable to resolve review flag.');
    }finally{
      setSavingId('');
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PLATFORM MODERATION</p><h1>Product reviews</h1></div></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="review-list">
        {reviews.map(review=><article className="panel review-card" key={review.id}>
          <div className="review-card-heading"><div><p>{review.product||'Deleted product'} · {review.buyer||'Buyer'}</p><h2>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)} <span>{review.rating}/5</span></h2></div><span className={review.status==='Published'?'status':'status review'}>{review.status}</span></div>
          <p className="review-byline">{new Date(review.createdAt).toLocaleDateString()} · Order {review.orderId.slice(-8).toUpperCase()}</p>
          <p className="review-copy">{review.text}</p>
          {review.sellerResponse&&<p className="seller-response"><strong>Seller response:</strong> {review.sellerResponse}</p>}
          {review.sellerFlag&&<p className="review-flag"><strong>Seller flagged:</strong> {review.sellerFlagReason}</p>}
          <div className="review-admin-actions"><button className="primary-action" disabled={savingId===review.id} onClick={()=>moderateReview(review,review.status==='Published'?'Hidden':'Published')}>{savingId===review.id?'Saving…':review.status==='Published'?'Hide review':'Publish review'}</button>{review.sellerFlag&&<button className="secondary-action" disabled={savingId===review.id} onClick={()=>resolveFlag(review)}>Resolve flag</button>}<button className="delete-action" disabled={savingId===review.id} onClick={()=>removeReview(review)}>Remove</button></div>
        </article>)}
        {!error&&reviews.length===0&&<p className="empty-state">No reviews have been submitted.</p>}
      </section>
    </section>
  );
}
