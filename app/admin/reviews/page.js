'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  deleteAdminReview,
  fetchAdminReviews,
  updateAdminReview,
} from '../../../lib/features/admin/adminSlice';

export default function AdminReviews() {
  const dispatch = useDispatch();
  const { reviews, reviewsError: error, reviewsStatus, savingReviewId } = useSelector((state) => state.admin);

  useEffect(() => {
    if (reviewsStatus === 'idle') dispatch(fetchAdminReviews());
  }, [dispatch, reviewsStatus]);

  function moderateReview(review, status) {
    dispatch(updateAdminReview({ reviewId: review.id, changes: { status } }));
  }

  function removeReview(review) {
    if (window.confirm('Remove this review permanently?')) dispatch(deleteAdminReview(review.id));
  }

  function resolveFlag(review) {
    dispatch(updateAdminReview({
      reviewId: review.id,
      changes: { status: review.status, clearFlag: true },
    }));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PLATFORM MODERATION</p><h1>Product reviews</h1></div></header>
      {error && <p className="empty-state" role="alert">{error}</p>}
      <section className="review-list">
        {reviews.map((review) => <article className="panel review-card" key={review.id}>
          <div className="review-card-heading"><div><p>{review.product || 'Deleted product'} · {review.buyer || 'Buyer'}</p><h2>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)} <span>{review.rating}/5</span></h2></div><span className={review.status === 'Published' ? 'status' : 'status review'}>{review.status}</span></div>
          <p className="review-byline">{new Date(review.createdAt).toLocaleDateString()} · Order {review.orderId.slice(-8).toUpperCase()}</p>
          <p className="review-copy">{review.text}</p>
          {review.sellerResponse && <p className="seller-response"><strong>Seller response:</strong> {review.sellerResponse}</p>}
          {review.sellerFlag && <p className="review-flag"><strong>Seller flagged:</strong> {review.sellerFlagReason}</p>}
          <div className="review-admin-actions"><button className="primary-action" disabled={savingReviewId === review.id} onClick={() => moderateReview(review, review.status === 'Published' ? 'Hidden' : 'Published')}>{savingReviewId === review.id ? 'Saving…' : review.status === 'Published' ? 'Hide review' : 'Publish review'}</button>{review.sellerFlag && <button className="secondary-action" disabled={savingReviewId === review.id} onClick={() => resolveFlag(review)}>Resolve flag</button>}<button className="delete-action" disabled={savingReviewId === review.id} onClick={() => removeReview(review)}>Remove</button></div>
        </article>)}
        {reviewsStatus === 'loading' && <p className="empty-state">Loading reviews…</p>}
        {reviewsStatus === 'succeeded' && reviews.length === 0 && <p className="empty-state">No reviews have been submitted.</p>}
      </section>
    </section>
  );
}
