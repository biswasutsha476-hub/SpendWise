import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, getProviderFlags } from './config/env.js';
import { ensureDatabaseConnected, getDatabaseStatus } from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { sanitizeMiddleware } from './utils/sanitize.js';
import { errorHandler } from './utils/errors.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import advisorRoutes from './routes/advisorRoutes.js';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(sanitizeMiddleware);
  app.use('/api', apiLimiter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'SpendWise — Smart Financial Management System API',
      health: '/api/health',
      appUrl: env.clientUrl,
    });
  });

  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.json({
      success: true,
      service: 'SpendWise API',
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: db,
      providers: getProviderFlags(),
    });
  });

  app.use('/api', async (req, res, next) => {
    if (req.path === '/health' || req.path === '/auth/providers') {
      return next();
    }
    let db = getDatabaseStatus();
    if (!db.connected) {
      await ensureDatabaseConnected();
      db = getDatabaseStatus();
    }
    if (!db.connected) {
      return res.status(503).json({
        success: false,
        code: 'DATABASE_UNAVAILABLE',
        message: 'MongoDB is not connected. Please check MONGODB_URI and Atlas Network Access (0.0.0.0/0).',
      });
    }
    return next();
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/advisor', advisorRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'API endpoint not found.',
    });
  });

  app.use(errorHandler);
  return app;
};
