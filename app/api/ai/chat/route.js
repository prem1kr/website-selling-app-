import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Product from '../../../../lib/db/models/Product';
import Order from '../../../../lib/db/models/Order';
import { serializeProduct } from '../../../../lib/db/serializers';
import { askConfiguredAI, findMarketplaceMatches } from '../../../../lib/marketplace-ai';

export async function POST(request) {
  try {
    const body = await request.json();
    const message = String(body.message || '').trim().slice(0, 500);
    if (!message) {
      return NextResponse.json({ error: 'Ask a marketplace question first.' }, { status: 400 });
    }

    await connectToDatabase();
    const products = await Product.find({ status: 'Published' }).sort({ rating: -1, sales: -1 }).limit(200).lean();
    if (products.length === 0) {
      return NextResponse.json({
        answer: 'There are no published products in the marketplace yet.',
        products: [],
        mode: 'catalog',
      });
    }

    const performance = await Order.aggregate([
      { $match: { status: 'paid', productId: { $in: products.map((product) => product._id) } } },
      { $group: { _id: '$productId', sales: { $sum: 1 } } },
    ]);
    const salesByProduct = new Map(performance.map((entry) => [String(entry._id), entry.sales]));
    const catalog = products.map((product) => ({
      ...serializeProduct(product),
      sales: salesByProduct.get(String(product._id)) || 0,
    }));

    const matches = findMarketplaceMatches(catalog, message, 5);
    const answer = await askConfiguredAI(message, matches);

    return NextResponse.json({
      answer,
      products: matches,
      mode: process.env.MARKETPLACE_AI_API_KEY ? 'connected' : 'catalog',
    });
  } catch (error) {
    console.error('Marketplace AI chat failed:', error);
    return NextResponse.json({ error: 'The marketplace AI is unavailable right now.' }, { status: 500 });
  }
}
