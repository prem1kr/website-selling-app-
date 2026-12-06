import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import Product from '../../../../lib/db/models/Product';
import Order from '../../../../lib/db/models/Order';
import { serializeProduct } from '../../../../lib/db/serializers';
import {
  askConfiguredAI,
  findMarketplaceMatches,
  getMarketplaceProductsById,
  getMarketplaceQuickReply,
  isProductFollowUp,
  shouldSearchCatalog,
} from '../../../../lib/marketplace-ai';

function normalizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-8).flatMap((entry) => {
    if (!entry || !['user', 'assistant'].includes(entry.role) || typeof entry.text !== 'string') return [];
    return [{
      role: entry.role,
      text: entry.text.trim().slice(0, 500),
      productIds: Array.isArray(entry.productIds)
        ? entry.productIds.filter((id) => /^[a-f\d]{24}$/i.test(id)).slice(0, 5)
        : [],
    }];
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const message = String(body.message || '').trim().slice(0, 500);
    if (!message) {
      return NextResponse.json({ error: 'Ask a marketplace question first.' }, { status: 400 });
    }

    const history = normalizeHistory(body.history);
    const quickReply = getMarketplaceQuickReply(message);
    if (quickReply) {
      return NextResponse.json({ answer: quickReply, products: [], mode: 'built-in' });
    }
    const previousProductIds = [...history]
      .reverse()
      .find((entry) => entry.role === 'assistant' && entry.productIds.length > 0)
      ?.productIds || [];
    const hasCatalogFollowUp = isProductFollowUp(message) && previousProductIds.length > 0;

    await connectToDatabase();
    const products = await Product.find({ status: 'Published' }).sort({ rating: -1, sales: -1 }).limit(200).lean();
    const productIds = products.map((product) => product._id);
    const performance = productIds.length
      ? await Order.aggregate([
        { $match: { status: 'paid', productId: { $in: productIds } } },
        { $group: { _id: '$productId', sales: { $sum: 1 } } },
      ])
      : [];
    const salesByProduct = new Map(performance.map((entry) => [String(entry._id), entry.sales]));
    const catalog = products.map((product) => ({
      ...serializeProduct(product),
      sales: salesByProduct.get(String(product._id)) || 0,
    }));

    const matches = hasCatalogFollowUp
      ? getMarketplaceProductsById(catalog, previousProductIds, 5)
      : findMarketplaceMatches(catalog, message, 5);
    const isGeneralQuestion = !shouldSearchCatalog(message) && !hasCatalogFollowUp && matches.length === 0;
    const answer = products.length || process.env.MARKETPLACE_AI_API_KEY || isGeneralQuestion
      ? await askConfiguredAI(message, matches, history)
      : 'There are no published products in the marketplace yet. I can still answer common questions about codeVALT.';

    return NextResponse.json({
      answer,
      products: matches,
      mode: process.env.MARKETPLACE_AI_API_KEY ? 'connected' : 'built-in',
    });
  } catch (error) {
    console.error('Marketplace AI chat failed:', error);
    return NextResponse.json({ error: 'The marketplace AI is unavailable right now.' }, { status: 500 });
  }
}
