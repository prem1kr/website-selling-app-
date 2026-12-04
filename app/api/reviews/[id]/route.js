import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Product from '../../../../lib/db/models/Product';
import Review from '../../../../lib/db/models/Review';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import { syncProductRating } from '../../../../lib/db/review-stats';
import { notifyAdmins, notifyUsers } from '../../../../lib/notifications/create-notification';

export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller', 'admin'])) {
      return NextResponse.json({ error: 'Seller or administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid review ID.' }, { status: 400 });
    }
    const review = await Review.findById(id);
    if (!review) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    const previousStatus = review.status;
    const previousSellerResponse = review.sellerResponse;
    const wasFlagged = review.sellerFlag;

    const body = await request.json();
    if (user.role === 'admin') {
      if (!['Published', 'Hidden'].includes(body.status)) {
        return NextResponse.json({ error: 'Choose Published or Hidden status.' }, { status: 400 });
      }
      review.status = body.status;
      if (body.clearFlag === true) {
        review.sellerFlag = false;
        review.sellerFlagReason = '';
      }
    } else {
      const product = await Product.findOne({ _id: review.productId, sellerId: user._id }).select('_id');
      if (!product) return NextResponse.json({ error: 'Review not found for your products.' }, { status: 404 });
      let changed = false;

      if (body.sellerResponse !== undefined) {
        const sellerResponse = String(body.sellerResponse).trim();
        if (sellerResponse.length > 1000) {
          return NextResponse.json({ error: 'Seller responses must be 1000 characters or fewer.' }, { status: 400 });
        }
        review.sellerResponse = sellerResponse;
        review.sellerRespondedAt = sellerResponse ? new Date() : null;
        changed = true;
      }
      if (body.flag === true) {
        const reason = String(body.reason || '').trim();
        if (reason.length < 5 || reason.length > 500) {
          return NextResponse.json({ error: 'Flag reason must be between 5 and 500 characters.' }, { status: 400 });
        }
        review.sellerFlag = true;
        review.sellerFlagReason = reason;
        changed = true;
      } else if (body.flag === false) {
        review.sellerFlag = false;
        review.sellerFlagReason = '';
        changed = true;
      }
      if (!changed) return NextResponse.json({ error: 'No review changes were provided.' }, { status: 400 });
    }

    await review.save();
    await syncProductRating(review.productId);
    if (user.role === 'seller' && !wasFlagged && review.sellerFlag) {
      await notifyAdmins({
        type: 'review_flagged',
        title: 'Review flagged for attention',
        message: `A seller flagged a review for administrator attention.`,
        href: '/admin/reviews',
        dedupeKey: `review-flagged:${review._id}:${review.updatedAt.getTime()}`,
      });
    }
    if (user.role === 'seller' && review.sellerResponse && review.sellerResponse !== previousSellerResponse) {
      await notifyUsers([review.buyerId], {
        type: 'review_response',
        title: 'Seller replied to your review',
        message: 'A seller responded to your product review.',
        href: '/buyer/purchases',
        dedupeKey: `review-response:${review._id}:${review.updatedAt.getTime()}`,
      });
    }
    if (user.role === 'admin' && review.status !== previousStatus) {
      await notifyUsers([review.buyerId], {
        type: 'review_moderation',
        title: review.status === 'Hidden' ? 'Review hidden' : 'Review restored',
        message: review.status === 'Hidden'
          ? 'An administrator changed the visibility of your review.'
          : 'Your review is visible in the marketplace again.',
        href: '/buyer/purchases',
        dedupeKey: `review-moderation:${review._id}:${review.status}:${review.updatedAt.getTime()}`,
      });
    }
    return NextResponse.json({ data: review });
  } catch (error) {
    console.error('Review update failed:', error);
    return NextResponse.json({ error: 'Unable to update review.' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid review ID.' }, { status: 400 });
    }
    const review = await Review.findByIdAndDelete(id);
    if (!review) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    await syncProductRating(review.productId);
    return NextResponse.json({ message: 'Review removed.' });
  } catch (error) {
    console.error('Review deletion failed:', error);
    return NextResponse.json({ error: 'Unable to remove review.' }, { status: 500 });
  }
}
