import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export const connectDatabase = async (uriOverride) => {
  const uri = uriOverride || env.mongodbUri;
  if (!uri) {
    console.warn('[DB] MONGODB_URI is not configured. Database operations will fail until MONGODB_URI is set.');
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  isConnected = true;
  console.log('[DB] Connected to MongoDB');
  return true;
};

export const getDatabaseStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  configured: Boolean(env.mongodbUri || isConnected),
});
