import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

const start = async () => {
  try {
    await connectDatabase();
  } catch (err) {
    console.error('[DB] Initial connection failed:', err.message);
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[SpendWise API] Running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});

start();
