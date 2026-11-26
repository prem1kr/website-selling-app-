import mongoose from 'mongoose';

const cache = globalThis.__mongooseConnection || { connection: null, promise: null };
globalThis.__mongooseConnection = cache;

export default async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured.');
  if (cache.connection) return cache.connection;

  if (!cache.promise) {
    cache.promise = mongoose.connect(mongoUri, {
      bufferCommands: false,
    }).then((connection) => connection);
  }

  try {
    cache.connection = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }

  return cache.connection;
}
