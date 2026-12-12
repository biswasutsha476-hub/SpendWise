import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let lastAttemptAt = 0;
let pendingConnect = null;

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

  if (pendingConnect) {
    return pendingConnect;
  }

  lastAttemptAt = Date.now();
  mongoose.set('strictQuery', true);
  pendingConnect = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 8000,
    })
    .then(() => {
      isConnected = true;
      console.log('[DB] Connected to MongoDB');
      return true;
    })
    .finally(() => {
      pendingConnect = null;
    });

  return pendingConnect;
};

export const ensureDatabaseConnected = async () => {
  if (mongoose.connection.readyState === 1) return true;
  if (!env.mongodbUri) return false;
  if (Date.now() - lastAttemptAt < 15000) return false;
  try {
    return await connectDatabase();
  } catch (err) {
    console.error('[DB] Reconnect attempt failed:', err.message);
    return false;
  }
};

export const getDatabaseStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  configured: Boolean(env.mongodbUri || isConnected),
});
