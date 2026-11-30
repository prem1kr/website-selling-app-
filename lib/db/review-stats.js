import mongoose from 'mongoose';
import Product from './models/Product';
import Review from './models/Review';

export async function syncProductRating(productId) {
  const [summary] = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(String(productId)), status: 'Published' } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { $set: { rating: summary ? Math.round(summary.average * 10) / 10 : 0, reviewCount: summary?.count || 0 } },
  );
}
