import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const signAuthToken = (userId, rememberMe = false) => {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_CONFIG_ERROR');
  }
  return jwt.sign({ sub: String(userId), type: 'auth' }, env.jwtSecret, {
    expiresIn: rememberMe ? '30d' : env.jwtExpiresIn || '7d',
  });
};

export const signPurposeToken = (payload, expiresIn = '15m') => {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_CONFIG_ERROR');
  }
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
};

export const verifyToken = (token) => {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500, 'SERVER_CONFIG_ERROR');
  }
  return jwt.verify(token, env.jwtSecret);
};

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  let token = '';

  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new AppError('Invalid or expired session. Please log in again.', 401, 'TOKEN_INVALID');
  }

  if (decoded.type !== 'auth' || !decoded.sub) {
    throw new AppError('Invalid authentication token.', 401, 'TOKEN_INVALID');
  }

  const user = await User.findById(decoded.sub).select('+passwordHash');
  if (!user) {
    throw new AppError('User account no longer exists.', 401, 'USER_NOT_FOUND');
  }

  req.userId = user._id;
  req.user = user;
  next();
});
