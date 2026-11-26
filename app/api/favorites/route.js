import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../lib/db/mongoose';
import Favorite from '../../../lib/db/models/Favorite';
import Product from '../../../lib/db/models/Product';
import { getCurrentUser, hasRole } from '../../../lib/auth/session';
import { serializeProduct } from '../../../lib/db/serializers';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer access required.' }, { status: user ? 403 : 401 });
    }
    const favorites = await Favorite.find({ userId: user._id }).select('productId');
    const products = await Product.find({ _id: { $in: favorites.map((item) => item.productId) }, status: 'Published' });
    return NextResponse.json({ data: products.map(serializeProduct) });
  } catch (error) {
    console.error('Favorites lookup failed:', error);
    return NextResponse.json({ error: 'Unable to load favorites.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer access required.' }, { status: user ? 403 : 401 });
    }
    const { productId } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }
    const productExists = await Product.exists({ _id: productId, status: 'Published' });
    if (!productExists) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    await Favorite.updateOne(
      { userId: user._id, productId },
      { $setOnInsert: { userId: user._id, productId } },
      { upsert: true },
    );
    return NextResponse.json({ message: 'Product added to favorites.' }, { status: 201 });
  } catch (error) {
    console.error('Favorite save failed:', error);
    return NextResponse.json({ error: 'Unable to save favorite.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['buyer'])) {
      return NextResponse.json({ error: 'Buyer access required.' }, { status: user ? 403 : 401 });
    }
    const { productId } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }
    await Favorite.deleteOne({ userId: user._id, productId });
    return NextResponse.json({ message: 'Product removed from favorites.' });
  } catch (error) {
    console.error('Favorite removal failed:', error);
    return NextResponse.json({ error: 'Unable to remove favorite.' }, { status: 500 });
  }
}
