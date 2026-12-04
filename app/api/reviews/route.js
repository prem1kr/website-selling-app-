import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../lib/db/mongoose';
import Order from '../../../lib/db/models/Order';
import Product from '../../../lib/db/models/Product';
import Review from '../../../lib/db/models/Review';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { syncProductRating } from '../../../lib/db/review-stats';
import { notifyUsers } from '../../../lib/notifications/create-notification';

function serializeReview(review, { includeOrderId = false, includeBuyerName = true } = {}) {
  const product = review.productId?.title ? review.productId : null;
  const buyer = (review.buyerId?.name || review.buyerId?.displayName) ? review.buyerId : null;
  return {
    id: String(review._id),
    productId: String(product?._id || review.productId),
    product: product?.title || '',
    ...(includeOrderId ? { orderId: String(review.orderId) } : {}),
    ...(includeBuyerName && buyer ? { buyer: buyer.displayName || buyer.name } : {}),
    rating: review.rating,
    text: review.text,
    status: review.status,
    sellerResponse: review.sellerResponse,
    sellerRespondedAt: review.sellerRespondedAt,
    sellerFlag: review.sellerFlag,
    sellerFlagReason: review.sellerFlagReason,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope');
    let reviews;

    if (scope === 'mine') {
      if (!hasRole(user, ['buyer'])) {
        return NextResponse.json({ error: 'Buyer access required.' }, { status: user ? 403 : 401 });
      }
      reviews = await Review.find({ buyerId: user._id }).sort({ updatedAt: -1 }).lean();
    } else if (scope === 'seller') {
      if (!hasRole(user, ['seller'])) {
        return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
      }
      const products = await Product.find({ sellerId: user._id }).select('_id').lean();
      reviews = await Review.find({ productId: { $in: products.map((product) => product._id) } })
        .populate('productId', 'title')
        .populate('buyerId', 'name displayName')
        .sort({ createdAt: -1 })
        .lean();
    } else if (scope === 'admin') {
      if (!hasRole(user, ['admin'])) {
        return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
      }
      reviews = await Review.find({})
        .populate('productId', 'title')
        .populate('buyerId', 'name displayName')
        .sort({ sellerFlag: -1, createdAt: -1 })
        .lean();
    } else {
      const productId = searchParams.get('productId');
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ error: 'A valid product ID is required.' }, { status: 400 });
      }
      reviews = await Review.find({ productId, status: 'Published' })
        .sort({ createdAt: -1 })
        .lean();
    }

    const includeOrderId = scope === 'mine' || scope === 'admin';
    const includeBuyerName = scope === 'seller' || scope === 'admin';
    return NextResponse.json({ data: reviews.map((review) => serializeReview(review, { includeOrderId, includeBuyerName })) });
  } catch (error) {
    console.error('Review listing failed:', error);
    return NextResponse.json({ error: 'Unable to load reviews.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer access required.' }, { status: user ? 403 : 401 });
    }

    const body = await request.json();
    const orderId = String(body.orderId || '');
    const rating = Number(body.rating);
    const text = String(body.text || '').trim();
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: 'A valid paid order is required.' }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be a whole number from 1 to 5.' }, { status: 400 });
    }
    if (text.length < 10 || text.length > 2000) {
      return NextResponse.json({ error: 'Review text must be between 10 and 2000 characters.' }, { status: 400 });
    }

    const order = await Order.findOne({ _id: orderId, buyerId: user._id, status: 'paid' }).select('productId').lean();
    if (!order) return NextResponse.json({ error: 'Only paid purchases can be reviewed.' }, { status: 403 });
    const product = await Product.findById(order.productId).select('sellerId title').lean();
    if (!product) {
      return NextResponse.json({ error: 'The purchased product is no longer available.' }, { status: 404 });
    }

    const existingReview = await Review.findOne({ orderId, buyerId: user._id }).select('_id').lean();
    const review = await Review.findOneAndUpdate(
      { orderId, buyerId: user._id },
      {
        $set: {
          productId: order.productId,
          rating,
          text,
        },
        $setOnInsert: { status: 'Published' },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    await syncProductRating(order.productId);
    if (!existingReview && product.sellerId) {
      await notifyUsers([product.sellerId], {
        type: 'new_review',
        title: 'New product review',
        message: `A buyer reviewed "${product.title}".`,
        href: '/seller/reviews',
        dedupeKey: `review-created:${review._id}`,
      });
    }
    return NextResponse.json({ data: serializeReview(review, { includeOrderId: true, includeBuyerName: false }) }, { status: 201 });
  } catch (error) {
    console.error('Review submission failed:', error);
    return NextResponse.json({ error: 'Unable to save review.' }, { status: 500 });
  }
}
