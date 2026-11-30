import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../../lib/db/mongoose';
import Order from '../../../../../lib/db/models/Order';
import Product from '../../../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../../../lib/auth/session';

export const runtime = 'nodejs';

function isAllowedCloudinaryUrl(url) {
  return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
}

async function isCloudinaryFileAvailable(url) {
  try {
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    return response.ok;
  } catch (error) {
    console.error('Unable to verify the Cloudinary package:', error);
    return false;
  }
}

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer sign-in required.' }, { status: user ? 403 : 401 });
    }

    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid order ID.' }, { status: 400 });
    }

    const order = await Order.findOne({ _id: id, buyerId: user._id, status: 'paid' })
      .select('productId')
      .lean();
    if (!order) {
      return NextResponse.json({ error: 'Paid purchase not found.' }, { status: 404 });
    }

    const product = await Product.findById(order.productId).select('sourceFile').lean();
    if (!product?.sourceFile) {
      return NextResponse.json({ error: 'The product package is unavailable.' }, { status: 404 });
    }

    const sourceUrl = new URL(product.sourceFile);
    if (!isAllowedCloudinaryUrl(sourceUrl)) {
      return NextResponse.json({ error: 'The product package URL is invalid.' }, { status: 502 });
    }

    if (!(await isCloudinaryFileAvailable(sourceUrl))) {
      return NextResponse.json(
        { error: 'The ZIP package is missing or unavailable in Cloudinary. Re-upload the source file.' },
        { status: 502 },
      );
    }

    return NextResponse.redirect(sourceUrl, {
      status: 302,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Product download failed:', error);
    return NextResponse.json({ error: 'Unable to download the product package.' }, { status: 500 });
  }
}
