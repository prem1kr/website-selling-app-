import { NextResponse } from 'next/server';
import connectToDatabase from '../../../lib/db/mongoose';
import Product from '../../../lib/db/models/Product';
import Order from '../../../lib/db/models/Order';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { serializeProduct } from '../../../lib/db/serializers';
import { getPlatformSettings } from '../../../lib/db/platform-settings';
import { notifyAdmins } from '../../../lib/notifications/create-notification';
import { normalizeProductGalleryImages } from '../../../lib/product-gallery';
import { isApkFileName } from '../../../lib/product-apk';

function cleanList(value) {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean).slice(0, 100) : [];
}

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    const { searchParams } = new URL(request.url);
    const query = String(searchParams.get('q') || '').trim().slice(0, 100);
    const category = String(searchParams.get('category') || '').trim();
    const mine = searchParams.get('mine') === '1';

    let filter = { status: 'Published' };
    if (mine) {
      if (!hasRole(user, ['seller', 'admin'])) {
        return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
      }
      filter = user.role === 'admin' ? {} : { sellerId: user._id };
    } else if (user?.role === 'admin' && searchParams.get('all') === '1') {
      filter = {};
    }

    if (category && category !== 'All products') {
      const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.category = { $regex: escapedCategory, $options: 'i' };
    }
    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escapedQuery, $options: 'i' } },
        { category: { $regex: escapedQuery, $options: 'i' } },
        { description: { $regex: escapedQuery, $options: 'i' } },
      ];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).limit(200);
    let data;
    if (products.length > 0) {
      const performance = await Order.aggregate([
        { $match: { status: 'paid', productId: { $in: products.map((product) => product._id) } } },
        {
          $group: {
            _id: {
              productId: '$productId',
              currency: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            },
            sales: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
      ]);
      const performanceByProduct = new Map();
      for (const entry of performance) {
        const productId = String(entry._id.productId);
        performanceByProduct.set(productId, [...(performanceByProduct.get(productId) || []), entry]);
      }
      data = products.map((product) => {
        const stats = performanceByProduct.get(String(product._id)) || [];
        const revenueByCurrency = stats.map((entry) => ({
          currency: entry._id.currency,
          amount: entry.revenue,
        }));
        return {
          ...serializeProduct(product, { includeDownloadFiles: mine }),
          sales: stats.reduce((total, entry) => total + entry.sales, 0),
          ...(mine ? {
            revenue: revenueByCurrency.find((entry) => entry.currency === product.currency)?.amount || 0,
            revenueByCurrency,
          } : {}),
        };
      });
    } else {
      data = [];
    }
    return NextResponse.json({ data, total: data.length });
  } catch (error) {
    console.error('Product listing failed:', error);
    return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller', 'admin'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }

    const body = await request.json();
    const isDraft = body.status === 'Draft';
    const title = String(body.title || '').trim() || (isDraft ? 'Untitled product' : '');
    const category = String(body.category || '').trim() || (isDraft ? 'Uncategorized' : '');
    const description = String(body.description || '').trim();
    const price = Number(body.price || 0);
    const galleryImages = normalizeProductGalleryImages(body.galleryImages, body.productImage);
    if (!title || !category || (!description && !isDraft) || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: 'Title, category, description, and a valid price are required.' }, { status: 400 });
    }

    const settings = await getPlatformSettings();
    const sellerCanPublish = user.role === 'admin' || (user.sellerApproved !== false && !settings.productModeration);
    const status = user.role === 'admin' && ['Draft', 'Review', 'Published'].includes(body.status)
      ? body.status
      : body.status === 'Draft' ? 'Draft' : sellerCanPublish ? 'Published' : 'Review';
    const appFile = category.toLowerCase() === 'mobile app' ? String(body.appFile || '').trim().slice(0, 2000) : '';
    const appFileName = category.toLowerCase() === 'mobile app' ? String(body.appFileName || '').trim().slice(0, 200) : '';
    if (user.role === 'admin' && price === 0
      && (category.toLowerCase() !== 'mobile app' || !appFile || !isApkFileName(appFileName))) {
      return NextResponse.json({ error: 'Free listings must be Mobile app products with an uploaded APK file.' }, { status: 400 });
    }

    const product = await Product.create({
      sellerId: user.role === 'seller' ? user._id : null,
      seller: user.displayName || user.name,
      title,
      category,
      description,
      price,
      status,
      badge: String(body.badge || '').trim().slice(0, 40),
      version: String(body.version || '1.0.0').trim().slice(0, 40),
      fileSize: String(body.fileSize || '').trim().slice(0, 40),
      currency: 'INR',
      demoUrl: String(body.demoUrl || '').trim().slice(0, 500),
      sourceFile: String(body.sourceFile || '').trim().slice(0, 2000),
      appFile,
      appFileName,
      publicApkDownload: user.role === 'admin'
        && status === 'Published'
        && price === 0
        && Boolean(appFile)
        && isApkFileName(appFileName),
      readmeFile: String(body.readmeFile || '').trim().slice(0, 2000),
      productImage: galleryImages[0] || '',
      galleryImages: galleryImages.slice(1),
      demoVideo: String(body.demoVideo || '').trim().slice(0, 2000),
      tech: cleanList(body.tech),
      features: cleanList(body.features),
      includes: cleanList(body.includes),
      lastUpdated: new Date().toLocaleDateString(),
    });

    if (product.status === 'Review' && product.sellerId) {
      await notifyAdmins({
        type: 'product_submitted',
        title: 'Product needs review',
        message: `"${product.title}" was submitted for moderation.`,
        href: '/admin/products',
        dedupeKey: `product-submitted:${product._id}:${product.updatedAt.getTime()}`,
      });
    }

    return NextResponse.json({ data: serializeProduct(product, { includeDownloadFiles: true }) }, { status: 201 });
  } catch (error) {
    console.error('Product creation failed:', error);
    return NextResponse.json({ error: 'Unable to create product.' }, { status: 500 });
  }
}
