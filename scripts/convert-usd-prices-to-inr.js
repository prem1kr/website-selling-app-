import mongoose from 'mongoose';
import { loadEnvConfig } from '@next/env';
import connectToDatabase from '../lib/db/mongoose.js';
import Product from '../lib/db/models/Product.js';
import { USD_TO_INR_RATE } from '../lib/currency.js';

loadEnvConfig(process.cwd());

try {
  await connectToDatabase();
  const result = await Product.collection.updateMany(
    {
      $or: [
        { currency: { $exists: false } },
        { currency: 'USD' },
        { currency: 'usd' },
      ],
    },
    [{
      $set: {
        price: { $round: [{ $multiply: ['$price', USD_TO_INR_RATE] }, 2] },
        currency: 'INR',
      },
    }],
  );
  console.log(`Converted ${result.modifiedCount} USD product prices to INR at ₹${USD_TO_INR_RATE} per USD.`);
} catch (error) {
  console.error('USD-to-INR product migration failed:', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
