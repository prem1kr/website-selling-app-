import mongoose from 'mongoose';
import connectToDatabase from '../lib/db/mongoose.js';
import Product from '../lib/db/models/Product.js';
import { products } from '../lib/store.js';
import { USD_TO_INR_RATE } from '../lib/currency.js';

try {
  await connectToDatabase();
  const existingCount = await Product.countDocuments();
  if (existingCount > 0) {
    console.log(`Seed skipped: ${existingCount} products already exist.`);
  } else {
    const seedProducts = products.map(({ id, ...product }) => ({
      ...product,
      price: Math.round(product.price * USD_TO_INR_RATE * 100) / 100,
      currency: 'INR',
      sellerId: null,
    }));
    await Product.insertMany(seedProducts);
    console.log(`Seeded ${seedProducts.length} sample products.`);
  }
} catch (error) {
  console.error('Product seed failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
