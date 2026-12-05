import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../../lib/db/mongoose';
import Product from '../../../../../lib/db/models/Product';
import { isPublicApkDownload } from '../../../../../lib/product-apk';

function isAllowedCloudinaryUrl(url) {
  return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
}

export async function GET(request, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const product = await Product.findById(id)
      .select('status category price appFile appFileName publicApkDownload')
      .lean();
    if (!isPublicApkDownload(product)) {
      return NextResponse.json({ error: 'Free APK not found.' }, { status: 404 });
    }

    let downloadUrl;
    try {
      downloadUrl = new URL(product.appFile);
    } catch {
      return NextResponse.json({ error: 'The APK file URL is invalid.' }, { status: 502 });
    }
    if (!isAllowedCloudinaryUrl(downloadUrl)) {
      return NextResponse.json({ error: 'The APK file URL is invalid.' }, { status: 502 });
    }

    return NextResponse.redirect(downloadUrl, {
      status: 302,
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Public APK download failed:', error);
    return NextResponse.json({ error: 'Unable to download this APK.' }, { status: 500 });
  }
}
