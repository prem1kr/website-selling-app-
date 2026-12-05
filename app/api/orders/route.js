import { NextResponse } from 'next/server';
import connectToDatabase from '../../../lib/db/mongoose';
import Order from '../../../lib/db/models/Order';
import Product from '../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { getPlatformSettings } from '../../../lib/db/platform-settings';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const downloads = searchParams.get('downloads') === '1';
    const razorpayOrderId = searchParams.get('razorpay_order_id');
    let filter;
    if (user.role === 'admin') filter = {};
    else if (user.role === 'seller') filter = { sellerId: user._id };
    else filter = { buyerId: user._id };
    if (razorpayOrderId) {
      if (user.role !== 'buyer') return NextResponse.json({ error: 'Buyer access required.' }, { status: 403 });
      filter = { buyerId: user._id, razorpayOrderId };
    }
    if (downloads) {
      if (!hasRole(user, ['buyer'])) return NextResponse.json({ error: 'Buyer access required.' }, { status: 403 });
      filter.status = 'paid';
    }
    const downloadsEnabled = downloads ? (await getPlatformSettings()).buyerDownloads : true;

    const orders = await Order.find(filter).populate('buyerId', 'name email').sort({ createdAt: -1 }).limit(200).lean();
    const productFields = downloads ? 'sourceFile appFile readmeFile productImage version fileSize' : 'productImage';
    const products = await Product.find({ _id: { $in: orders.map((order) => order.productId) } }).select(productFields).lean();
    const productById = new Map(products.map((product) => [String(product._id), product]));
    const data = orders.map((order) => {
      const product = productById.get(String(order.productId));
      return {
        id: String(order._id),
        productId: String(order.productId),
        product: order.productTitle,
        productImage: product?.productImage || '',
        amount: order.amount,
        currency: order.currency || 'USD',
        status: order.status,
        createdAt: order.createdAt,
        buyer: order.buyerId?.name || '',
        buyerEmail: order.buyerId?.email || '',
        ...(downloads ? {
          download: downloadsEnabled && product ? {
            sourceFile: product.sourceFile || '',
            appFile: product.appFile || '',
            productImage: product.productImage || '',
            version: product.version || '',
            fileSize: product.fileSize || '',
            readmeAvailable: Boolean(product.readmeFile),
          } : null,
          downloadsEnabled,
        } : {}),
      };
    });
    return NextResponse.json({ data });
  } catch (error) {
    console.error('Order listing failed:', error);
    return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 });
  }
}
