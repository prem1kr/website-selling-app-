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

function getAttachmentUrl(sourceUrl) {
  const attachmentUrl = new URL(sourceUrl);
  const uploadPath = '/raw/upload/';
  const uploadPathIndex = attachmentUrl.pathname.indexOf(uploadPath);
  if (uploadPathIndex === -1) return attachmentUrl;

  const insertionPoint = uploadPathIndex + uploadPath.length;
  if (!attachmentUrl.pathname.slice(insertionPoint).startsWith('fl_attachment/')) {
    attachmentUrl.pathname = `${attachmentUrl.pathname.slice(0, insertionPoint)}fl_attachment/${attachmentUrl.pathname.slice(insertionPoint)}`;
  }
  return attachmentUrl;
}

async function fetchCloudinaryFile(url) {
  let currentUrl = url;

  for (let redirects = 0; redirects <= 3; redirects += 1) {
    const response = await fetch(currentUrl, { redirect: 'manual' });
    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get('location');
    if (!location) return response;

    currentUrl = new URL(location, currentUrl);
    if (!isAllowedCloudinaryUrl(currentUrl)) {
      throw new Error('Cloudinary returned an unsupported download location.');
    }
  }

  throw new Error('Cloudinary redirected the download too many times.');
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

    const fileResponse = await fetchCloudinaryFile(sourceUrl);
    if (!fileResponse.ok || !fileResponse.body) {
      console.error(`Cloudinary download returned status ${fileResponse.status}; redirecting buyer to the attachment URL.`);
      return NextResponse.redirect(getAttachmentUrl(sourceUrl));
    }

    let filename = decodeURIComponent(sourceUrl.pathname.split('/').pop() || 'product-download');
    filename = filename.replace(/[\r\n"\\]/g, '_').slice(0, 180) || 'product-download';

    return new Response(fileResponse.body, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        'Content-Type': 'application/octet-stream',
      },
    });
  } catch (error) {
    console.error('Product download failed:', error);
    return NextResponse.json({ error: 'Unable to download the product package.' }, { status: 500 });
  }
}
