import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import Product from '../../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import { serializeProduct } from '../../../../lib/db/serializers';
import { getPlatformSettings } from '../../../../lib/db/platform-settings';
import { notifyAdmins, notifyUsers } from '../../../../lib/notifications/create-notification';
import { normalizeProductGalleryImages } from '../../../../lib/product-gallery';
import { isApkFileName } from '../../../../lib/product-apk';

async function findAccessibleProduct(id, user) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const product = await Product.findById(id);
  if (!product) return null;
  if (product.status === 'Published' || hasRole(user, ['admin'])) return product;
  if (user?.role === 'seller' && String(product.sellerId) === String(user._id)) return product;
  return null;
}

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const user = await getCurrentUser(request);
    const product = await findAccessibleProduct(id, user);
    if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    const canManageProduct = hasRole(user, ['admin'])
      || (user?.role === 'seller' && String(product.sellerId) === String(user._id));
    return NextResponse.json({ data: serializeProduct(product, { includeDownloadFiles: canManageProduct }) });
  } catch (error) {
    console.error('Product lookup failed:', error);
    return NextResponse.json({ error: 'Unable to load product.' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller', 'admin'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const product = await Product.findById(id);
    if (!product || (user.role !== 'admin' && String(product.sellerId) !== String(user._id))) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    const previousStatus = product.status;

    const body = await request.json();
    const settings = await getPlatformSettings();
    for (const field of ['title', 'category', 'description', 'badge', 'version', 'fileSize', 'demoUrl', 'sourceFile', 'appFile', 'appFileName', 'readmeFile', 'productImage', 'demoVideo']) {
      if (body[field] !== undefined) product[field] = String(body[field]).trim();
    }
    if (body.galleryImages !== undefined) {
      const galleryImages = normalizeProductGalleryImages(body.galleryImages, product.productImage);
      product.productImage = galleryImages[0] || '';
      product.galleryImages = galleryImages.slice(1);
    }
    if (product.category.toLowerCase() !== 'mobile app') product.appFile = '';
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ error: 'Price must be a non-negative number.' }, { status: 400 });
      }
      product.price = price;
      product.currency = 'INR';
    }
    for (const field of ['tech', 'features', 'includes']) {
      if (body[field] !== undefined) product[field] = Array.isArray(body[field]) ? body[field].map(String).slice(0, 100) : [];
    }
    if (user.role === 'admin' && ['Draft', 'Review', 'Published', 'Rejected'].includes(body.status)) {
      product.status = body.status;
    } else if (user.role === 'seller' && ['Draft', 'Review', 'Published'].includes(body.status)) {
      if (body.status === 'Published' && product.status !== 'Published' && (settings.productModeration || user.sellerApproved === false)) {
        return NextResponse.json({ error: 'Administrator approval is required before this product can be published.' }, { status: 403 });
      }
      product.status = body.status === 'Draft'
        ? 'Draft'
        : !settings.productModeration && user.sellerApproved !== false ? 'Published' : 'Review';
    }
    if (user.role === 'admin' && product.price === 0
      && (product.category.trim().toLowerCase() !== 'mobile app' || !product.appFile || !isApkFileName(product.appFileName))) {
      return NextResponse.json({ error: 'Free listings must be Mobile app products with an uploaded APK file.' }, { status: 400 });
    }
    product.publicApkDownload = user.role === 'admin'
      && product.status === 'Published'
      && product.category.trim().toLowerCase() === 'mobile app'
      && product.price === 0
      && Boolean(product.appFile)
      && isApkFileName(product.appFileName);
    product.lastUpdated = new Date().toLocaleDateString();
    await product.save();
    if (user.role === 'seller' && product.status === 'Review') {
      await notifyAdmins({
        type: 'product_submitted',
        title: 'Product needs review',
        message: `"${product.title}" was updated and is awaiting moderation.`,
        href: '/admin/products',
        dedupeKey: `product-submitted:${product._id}:${product.updatedAt.getTime()}`,
      });
    } else if (user.role === 'admin' && previousStatus !== product.status && product.sellerId) {
      const moderationNotification = product.status === 'Published'
        ? {
          type: 'product_approved',
          title: 'Product approved',
          message: `"${product.title}" is now published in the marketplace.`,
        }
        : product.status === 'Rejected'
          ? {
            type: 'product_rejected',
            title: 'Product not approved',
            message: `"${product.title}" was not approved. Review the listing in your products.`,
          }
          : null;
      if (moderationNotification) {
        await notifyUsers([product.sellerId], {
          ...moderationNotification,
          href: '/seller/products',
          dedupeKey: `product-status:${product._id}:${product.status}:${product.updatedAt.getTime()}`,
        });
      }
    }
    return NextResponse.json({ data: serializeProduct(product, { includeDownloadFiles: true }) });
  } catch (error) {
    console.error('Product update failed:', error);
    return NextResponse.json({ error: 'Unable to update product.' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller', 'admin'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const filter = user.role === 'admin' ? { _id: id } : { _id: id, sellerId: user._id };
    const product = await Product.findOneAndDelete(filter);
    if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    return NextResponse.json({ message: 'Product deleted.' });
  } catch (error) {
    console.error('Product deletion failed:', error);
    return NextResponse.json({ error: 'Unable to delete product.' }, { status: 500 });
  }
}
