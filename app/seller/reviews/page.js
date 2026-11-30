'use client';

import { useEffect, useState } from 'react';

export default function SellerReviews() {
  const [reviews,setReviews]=useState([]);
  const [responses,setResponses]=useState({});
  const [flagReasons,setFlagReasons]=useState({});
  const [savingId,setSavingId]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');

  useEffect(()=>{
    fetch('/api/reviews?scope=seller').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load reviews.');
      setReviews(result.data);
      setResponses(Object.fromEntries(result.data.map(review=>[review.id,review.sellerResponse||''])));
      setFlagReasons(Object.fromEntries(result.data.map(review=>[review.id,review.sellerFlagReason||''])));
    }).catch(loadError=>setError(loadError.message||'Unable to load reviews.'));
  },[]);

  async function updateReview(review,changes,successMessage) {
    setSavingId(review.id);
    setError('');
    setNotice('');
    try{
      const response=await fetch(`/api/reviews/${review.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to update review.');
      setReviews(current=>current.map(item=>item.id===review.id?{...item,sellerResponse:changes.sellerResponse!==undefined?changes.sellerResponse:item.sellerResponse,sellerRespondedAt:changes.sellerResponse!==undefined?(changes.sellerResponse?new Date().toISOString():null):item.sellerRespondedAt,sellerFlag:changes.flag===true?true:changes.flag===false?false:item.sellerFlag,sellerFlagReason:changes.flag===true?changes.reason:changes.flag===false?'':item.sellerFlagReason}:item));
      setNotice(successMessage);
    }catch(updateError){
      setError(updateError.message||'Unable to update review.');
    }finally{
      setSavingId('');
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCT FEEDBACK</p><h1>Customer reviews</h1></div></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      {notice&&<p className="review-notice" role="status">{notice}</p>}
      <section className="review-list">
        {reviews.map(review=><article className="panel review-card" key={review.id}>
          <div className="review-card-heading"><div><p>{review.product||'Your product'}</p><h2>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)} <span>{review.rating}/5</span></h2></div><span className={review.status==='Published'?'status':'status review'}>{review.status}</span></div>
          <p className="review-byline">By {review.buyer||'Buyer'} · {new Date(review.createdAt).toLocaleDateString()}</p>
          <p className="review-copy">{review.text}</p>
          {review.sellerFlag&&<p className="review-flag">Flagged for admin: {review.sellerFlagReason}</p>}
          <label>Your response<textarea value={responses[review.id]||''} maxLength={1000} onChange={event=>setResponses(current=>({...current,[review.id]:event.target.value}))} placeholder="Reply to the buyer (optional)." /></label>
          <button className="primary-action" disabled={savingId===review.id} onClick={()=>updateReview(review,{sellerResponse:responses[review.id]||''},'Response saved.')}>{savingId===review.id?'Saving…':'Save response'}</button>
          <label>Flag for admin<input value={flagReasons[review.id]||''} maxLength={500} onChange={event=>setFlagReasons(current=>({...current,[review.id]:event.target.value}))} placeholder="Explain why this review needs attention." /></label>
          {review.sellerFlag?<button className="secondary-action" disabled={savingId===review.id} onClick={()=>updateReview(review,{flag:false},'Flag removed.')}>Remove flag</button>:<button className="secondary-action" disabled={savingId===review.id} onClick={()=>updateReview(review,{flag:true,reason:flagReasons[review.id]||''},'Review flagged for admin.')}>Flag for admin</button>}
        </article>)}
        {!error&&reviews.length===0&&<p className="empty-state">No product reviews yet.</p>}
      </section>
    </section>
  );
}
