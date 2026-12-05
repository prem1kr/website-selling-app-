import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../../lib/db/mongoose';
import Order from '../../../../../lib/db/models/Order';
import Product from '../../../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../../../lib/auth/session';
import { getPlatformSettings } from '../../../../../lib/db/platform-settings';
import { MAX_PRODUCT_README_BYTES } from '../../../../../lib/product-readme';

export const runtime = 'nodejs';

function isAllowedCloudinaryUrl(url) {
  return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
}

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer sign-in required.' }, { status: user ? 403 : 401 });
    }
    const settings = await getPlatformSettings();
    if (!settings.buyerDownloads) {
      return NextResponse.json({ error: 'Buyer downloads are currently disabled by the administrator.' }, { status: 403 });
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

    const downloadType = new URL(request.url).searchParams.get('type') || 'source';
    const fileField = downloadType === 'app' ? 'appFile' : downloadType === 'source' ? 'sourceFile' : downloadType === 'readme' ? 'readmeFile' : null;
    if (!fileField) {
      return NextResponse.json({ error: 'Invalid download type.' }, { status: 400 });
    }

    const product = await Product.findById(order.productId).select(fileField).lean();
    const fileUrl = product?.[fileField];
    if (!fileUrl) {
      return NextResponse.json({ error: 'The requested product file is unavailable.' }, { status: 404 });
    }

    let downloadUrl;
    try {
      downloadUrl = new URL(fileUrl);
    } catch {
      return NextResponse.json({ error: 'The product file URL is invalid.' }, { status: 502 });
    }
    if (!isAllowedCloudinaryUrl(downloadUrl)) {
      return NextResponse.json({ error: 'The product file URL is invalid.' }, { status: 502 });
    }

    if (downloadType === 'readme') {
      const response = await fetch(downloadUrl, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!response.ok || !response.body) {
        return NextResponse.json({ error: 'The README.md file could not be retrieved.' }, { status: 502 });
      }

      const reader = response.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_PRODUCT_README_BYTES) {
          await reader.cancel();
          return NextResponse.json({ error: 'The README.md file exceeds the 2 MB download limit.' }, { status: 413 });
        }
        chunks.push(value);
      }

      const contents = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        contents.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return new Response(contents, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': 'attachment; filename="README.md"',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    return NextResponse.redirect(downloadUrl, {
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
