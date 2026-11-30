'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSellerReviews, setSellerReviewDraft, updateSellerReview } from '../../../lib/features/seller/sellerSlice';

export default function SellerReviews() {
  const dispatch = useDispatch();
  const { reviews, reviewsStatus, reviewsError, reviewsNotice, reviewDrafts, savingReviewId } = useSelector((state) => state.seller);

  useEffect(() => {
    dispatch(fetchSellerReviews());
  }, [dispatch]);

  function updateReview(review, changes, successMessage) {
    dispatch(updateSellerReview({ reviewId: review.id, changes, successMessage }));
  }

  function changeDraft(reviewId, field, value) {
    dispatch(setSellerReviewDraft({ reviewId, field, value }));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCT FEEDBACK</p><h1>Customer reviews</h1></div></header>
      {reviewsError&&<p className="empty-state" role="alert">{reviewsError}</p>}
      {reviewsNotice&&<p className="review-notice" role="status">{reviewsNotice}</p>}
      <section className="review-list">
        {reviewsStatus==='loading'&&<p className="empty-state">Loading reviews…</p>}
        {reviews.map(review=><article className="panel review-card" key={review.id}>
          <div className="review-card-heading"><div><p>{review.product||'Your product'}</p><h2>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)} <span>{review.rating}/5</span></h2></div><span className={review.status==='Published'?'status':'status review'}>{review.status}</span></div>
          <p className="review-byline">By {review.buyer||'Buyer'} · {new Date(review.createdAt).toLocaleDateString()}</p>
          <p className="review-copy">{review.text}</p>
          {review.sellerFlag&&<p className="review-flag">Flagged for admin: {review.sellerFlagReason}</p>}
          <label>Your response<textarea value={reviewDrafts.responses[review.id]||''} maxLength={1000} onChange={event=>changeDraft(review.id,'responses',event.target.value)} placeholder="Reply to the buyer (optional)." /></label>
          <button className="primary-action" disabled={savingReviewId===review.id} onClick={()=>updateReview(review,{sellerResponse:reviewDrafts.responses[review.id]||''},'Response saved.')}>{savingReviewId===review.id?'Saving…':'Save response'}</button>
          <label>Flag for admin<input value={reviewDrafts.flagReasons[review.id]||''} maxLength={500} onChange={event=>changeDraft(review.id,'flagReasons',event.target.value)} placeholder="Explain why this review needs attention." /></label>
          {review.sellerFlag?<button className="secondary-action" disabled={savingReviewId===review.id} onClick={()=>updateReview(review,{flag:false},'Flag removed.')}>Remove flag</button>:<button className="secondary-action" disabled={savingReviewId===review.id} onClick={()=>updateReview(review,{flag:true,reason:reviewDrafts.flagReasons[review.id]||''},'Review flagged for admin.')}>Flag for admin</button>}
        </article>)}
        {reviewsStatus==='succeeded'&&reviews.length===0&&<p className="empty-state">No product reviews yet.</p>}
      </section>
    </section>
  );
}
