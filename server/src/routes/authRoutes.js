import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env, getProviderFlags } from '../config/env.js';
import { User } from '../models/User.js';
import { OAuthExchange } from '../models/OAuthExchange.js';
import { requireAuth, signAuthToken, signPurposeToken, verifyToken } from '../middleware/auth.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimit.js';
import { issueAndDeliverOtp, verifyIssuedOtp } from '../services/otpService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { normalizePhone } from '../utils/sanitize.js';

const router = express.Router();

const onboardingFieldsSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(20, 'Phone number is too long'),
  age: z.coerce.number().int().min(13, 'Age must be at least 13').max(120, 'Enter a valid age'),
  gender: z
    .enum(['', 'Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other'])
    .optional()
    .default(''),

  schoolName: z.string().trim().min(2, 'School or college name is required').max(140),
  courseDepartment: z.string().trim().min(2, 'Course / Department is required').max(120),
  educationLevel: z.string().trim().min(2, 'Education level is required').max(80),
  academicYear: z.string().trim().min(1, 'Current academic year is required').max(50),
  semester: z.string().trim().min(1, 'Current semester is required').max(50),

  monthlyIncome: z.coerce.number().min(0, 'Monthly income cannot be negative'),
  incomeSource: z.string().trim().min(2, 'Income source is required').max(80),
  familySupport: z.coerce.number().min(0, 'Family support cannot be negative'),
  expectedMonthlyExpenses: z.coerce.number().min(0, 'Monthly expenses cannot be negative').optional().default(0),
  initialSavings: z.coerce.number().min(0, 'Initial savings cannot be negative'),
  monthlySavingsTarget: z.coerce.number().min(0, 'Monthly savings target cannot be negative'),

  savingsGoal: z.string().trim().min(2, 'Savings goal is required').max(140),
  targetAmount: z.coerce.number().positive('Target amount must be greater than 0'),
  targetDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid target date'),
});

const registerSchema = onboardingFieldsSchema.extend({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password is too long'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

router.get('/providers', (_req, res) => {
  res.json({
    success: true,
    providers: getProviderFlags(),
  });
});

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.parse(req.body);

    const existing = await User.findOne({ email: parsed.email });
    if (existing) {
      throw new AppError('An account with this email already exists. Please log in instead.', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await User.create({
      fullName: parsed.fullName,
      email: parsed.email,
      phone: normalizePhone(parsed.phone),
      age: parsed.age,
      gender: parsed.gender || '',
      passwordHash,
      onboardingCompleted: true,
      schoolName: parsed.schoolName,
      courseDepartment: parsed.courseDepartment,
      educationLevel: parsed.educationLevel,
      academicYear: parsed.academicYear,
      semester: parsed.semester,
      monthlyIncome: parsed.monthlyIncome,
      incomeSource: parsed.incomeSource,
      familySupport: parsed.familySupport,
      expectedMonthlyExpenses: parsed.expectedMonthlyExpenses || 0,
      initialSavings: parsed.initialSavings,
      monthlySavingsTarget: parsed.monthlySavingsTarget,
      savingsGoal: parsed.savingsGoal,
      targetAmount: parsed.targetAmount,
      targetDate: new Date(parsed.targetDate),
    });

    const token = signAuthToken(user._id, true);
    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  })
);

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password, rememberMe } = loginSchema.parse(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.passwordHash) {
      throw new AppError(
        'This account uses Google or GitHub sign-in. Please continue with your connected OAuth provider or reset your password to set one.',
        401,
        'OAUTH_ACCOUNT_NO_PASSWORD'
      );
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken(user._id, rememberMe);
    res.json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  })
);

router.post('/logout', (_req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      user: req.user.toSafeObject(),
    });
  })
);

router.post(
  '/complete-onboarding',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = onboardingFieldsSchema.parse(req.body);
    const user = req.user;

    user.fullName = parsed.fullName;
    user.phone = normalizePhone(parsed.phone);
    user.age = parsed.age;
    user.gender = parsed.gender || '';
    user.schoolName = parsed.schoolName;
    user.courseDepartment = parsed.courseDepartment;
    user.educationLevel = parsed.educationLevel;
    user.academicYear = parsed.academicYear;
    user.semester = parsed.semester;
    user.monthlyIncome = parsed.monthlyIncome;
    user.incomeSource = parsed.incomeSource;
    user.familySupport = parsed.familySupport;
    user.expectedMonthlyExpenses = parsed.expectedMonthlyExpenses || 0;
    user.initialSavings = parsed.initialSavings;
    user.monthlySavingsTarget = parsed.monthlySavingsTarget;
    user.savingsGoal = parsed.savingsGoal;
    user.targetAmount = parsed.targetAmount;
    user.targetDate = new Date(parsed.targetDate);
    user.onboardingCompleted = true;

    await user.save();

    res.json({
      success: true,
      message: 'Registration completed successfully.',
      user: user.toSafeObject(),
    });
  })
);

// Helper to create one-time exchange code after OAuth success
const issueOAuthExchangeRedirect = async (res, userId) => {
  const rawCode = crypto.randomBytes(32).toString('hex');
  const codeHash = crypto.createHash('sha256').update(rawCode).digest('hex');

  await OAuthExchange.create({
    codeHash,
    userId,
    expiresAt: new Date(Date.now() + 2 * 60 * 1000),
  });

  const redirectUrl = new URL('/oauth/callback', env.clientUrl);
  redirectUrl.searchParams.set('code', rawCode);
  return res.redirect(redirectUrl.toString());
};

const redirectOAuthError = (res, message) => {
  const redirectUrl = new URL('/login', env.clientUrl);
  redirectUrl.searchParams.set('oauthError', message);
  return res.redirect(redirectUrl.toString());
};

const getServerOrigin = (req) => {
  const forwardedHost = String(req.get('x-forwarded-host') || '').split(',')[0].trim();
  if (forwardedHost && forwardedHost.endsWith('.vercel.app')) {
    return `https://${forwardedHost}`;
  }
  if (env.serverUrl) return env.serverUrl;
  const host = req.get('host');
  if (host) return `${req.protocol}://${host}`;
  return `http://localhost:${env.port}`;
};

// ---------------- GOOGLE OAUTH 2.0 ----------------
router.get('/google', (req, res) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    return res.status(503).json({
      success: false,
      code: 'GOOGLE_OAUTH_NOT_CONFIGURED',
      message: 'Google OAuth is not configured yet. Please provide GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
    });
  }

  const state = signPurposeToken({ provider: 'google', nonce: crypto.randomBytes(12).toString('hex') }, '10m');
  const callbackUrl = `${getServerOrigin(req)}/api/auth/google/callback`;

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', env.googleClientId);
  authUrl.searchParams.set('redirect_uri', callbackUrl);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('access_type', 'online');
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('state', state);

  res.redirect(authUrl.toString());
});

router.get(
  '/google/callback',
  asyncHandler(async (req, res) => {
    const { code, state, error } = req.query;
    if (error) {
      return redirectOAuthError(res, 'Google sign-in was cancelled or denied.');
    }
    if (!code || !state) {
      return redirectOAuthError(res, 'Invalid Google OAuth callback parameters.');
    }

    try {
      const verifiedState = verifyToken(String(state));
      if (verifiedState.provider !== 'google') {
        return redirectOAuthError(res, 'Invalid OAuth state.');
      }
    } catch {
      return redirectOAuthError(res, 'Google OAuth session expired. Please try again.');
    }

    const callbackUrl = `${getServerOrigin(req)}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        redirect_uri: callbackUrl,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      return redirectOAuthError(res, 'Failed to exchange Google authorization code.');
    }

    const tokenJson = await tokenRes.json();
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      return redirectOAuthError(res, 'Failed to fetch your Google profile.');
    }

    const profile = await profileRes.json();
    if (!profile.email) {
      return redirectOAuthError(res, 'Google did not provide an email address.');
    }

    const email = String(profile.email).toLowerCase().trim();
    let user = await User.findOne({
      $or: [{ 'authProviders.googleId': String(profile.id) }, { email }],
    });

    if (!user) {
      user = await User.create({
        fullName: profile.name || email.split('@')[0],
        email,
        avatarUrl: profile.picture || '',
        authProviders: { googleId: String(profile.id) },
        onboardingCompleted: false,
      });
    } else {
      user.authProviders = user.authProviders || {};
      user.authProviders.googleId = String(profile.id);
      if (!user.avatarUrl && profile.picture) {
        user.avatarUrl = profile.picture;
      }
      await user.save();
    }

    return issueOAuthExchangeRedirect(res, user._id);
  })
);

// ---------------- GITHUB OAUTH 2.0 ----------------
router.get('/github', (req, res) => {
  if (!env.githubClientId || !env.githubClientSecret) {
    return res.status(503).json({
      success: false,
      code: 'GITHUB_OAUTH_NOT_CONFIGURED',
      message: 'GitHub OAuth is not configured yet. Please provide GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.',
    });
  }

  const state = signPurposeToken({ provider: 'github', nonce: crypto.randomBytes(12).toString('hex') }, '10m');
  const callbackUrl = `${getServerOrigin(req)}/api/auth/github/callback`;

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', env.githubClientId);
  authUrl.searchParams.set('redirect_uri', callbackUrl);
  authUrl.searchParams.set('scope', 'read:user user:email');
  authUrl.searchParams.set('state', state);

  res.redirect(authUrl.toString());
});

router.get(
  '/github/callback',
  asyncHandler(async (req, res) => {
    const { code, state, error } = req.query;
    if (error) {
      return redirectOAuthError(res, 'GitHub sign-in was cancelled or denied.');
    }
    if (!code || !state) {
      return redirectOAuthError(res, 'Invalid GitHub OAuth callback parameters.');
    }

    try {
      const verifiedState = verifyToken(String(state));
      if (verifiedState.provider !== 'github') {
        return redirectOAuthError(res, 'Invalid OAuth state.');
      }
    } catch {
      return redirectOAuthError(res, 'GitHub OAuth session expired. Please try again.');
    }

    const callbackUrl = `${getServerOrigin(req)}/api/auth/github/callback`;
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: env.githubClientId,
        client_secret: env.githubClientSecret,
        code: String(code),
        redirect_uri: callbackUrl,
      }),
    });

    if (!tokenRes.ok) {
      return redirectOAuthError(res, 'Failed to exchange GitHub authorization code.');
    }

    const tokenJson = await tokenRes.json();
    if (!tokenJson.access_token) {
      return redirectOAuthError(res, 'GitHub access token missing from response.');
    }

    const headers = {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SpendWise-App',
    };

    const userRes = await fetch('https://api.github.com/user', { headers });
    if (!userRes.ok) {
      return redirectOAuthError(res, 'Failed to fetch your GitHub profile.');
    }
    const ghUser = await userRes.json();

    let email = ghUser.email ? String(ghUser.email).toLowerCase().trim() : '';
    if (!email) {
      const emailsRes = await fetch('https://api.github.com/user/emails', { headers });
      if (emailsRes.ok) {
        const emails = await emailsRes.json();
        const primary =
          emails.find((e) => e.primary && e.verified) ||
          emails.find((e) => e.verified) ||
          emails[0];
        if (primary?.email) {
          email = String(primary.email).toLowerCase().trim();
        }
      }
    }

    if (!email) {
      return redirectOAuthError(res, 'Unable to read a verified email address from your GitHub account.');
    }

    let user = await User.findOne({
      $or: [{ 'authProviders.githubId': String(ghUser.id) }, { email }],
    });

    if (!user) {
      user = await User.create({
        fullName: ghUser.name || ghUser.login || email.split('@')[0],
        email,
        avatarUrl: ghUser.avatar_url || '',
        authProviders: { githubId: String(ghUser.id) },
        onboardingCompleted: false,
      });
    } else {
      user.authProviders = user.authProviders || {};
      user.authProviders.githubId = String(ghUser.id);
      if (!user.avatarUrl && ghUser.avatar_url) {
        user.avatarUrl = ghUser.avatar_url;
      }
      await user.save();
    }

    return issueOAuthExchangeRedirect(res, user._id);
  })
);

router.post(
  '/oauth/exchange',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { code } = z.object({ code: z.string().min(10) }).parse(req.body);
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');

    const record = await OAuthExchange.findOneAndUpdate(
      { codeHash, used: false, expiresAt: { $gt: new Date() } },
      { $set: { used: true } },
      { new: true }
    );

    if (!record) {
      throw new AppError('OAuth login session expired or already used.', 400, 'OAUTH_CODE_INVALID');
    }

    const user = await User.findById(record.userId).select('+passwordHash');
    if (!user) {
      throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
    }

    const token = signAuthToken(user._id, true);
    res.json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  })
);

// ---------------- FORGOT PASSWORD & REAL OTP ----------------
const sendOtpSchema = z.object({
  channel: z.enum(['email', 'sms']),
  identifier: z.string().trim().min(3, 'Please enter your registered email or phone number'),
});

const verifyOtpSchema = z.object({
  channel: z.enum(['email', 'sms']),
  identifier: z.string().trim().min(3),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit number'),
});

const resetPasswordSchema = z.object({
  resetToken: z.string().min(10, 'Invalid reset token'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long').max(128),
});

router.post(
  '/forgot-password/send-otp',
  otpLimiter,
  asyncHandler(async (req, res) => {
    const { channel, identifier } = sendOtpSchema.parse(req.body);

    const normalizedId = channel === 'email' ? identifier.toLowerCase() : normalizePhone(identifier);
    const user =
      channel === 'email'
        ? await User.findOne({ email: normalizedId })
        : await User.findOne({ phone: normalizedId });

    if (!user) {
      throw new AppError(
        channel === 'email'
          ? 'No SpendWise account found with that email address.'
          : 'No SpendWise account found with that phone number.',
        404,
        'ACCOUNT_NOT_FOUND'
      );
    }

    const result = await issueAndDeliverOtp({
      identifier: normalizedId,
      channel,
      purpose: 'password_reset',
      userId: user._id,
      fullName: user.fullName,
    });

    res.json({
      success: true,
      message:
        channel === 'email'
          ? `Verification code sent to ${normalizedId}.`
          : `Verification SMS sent to ${normalizedId}.`,
      ...result,
    });
  })
);

router.post(
  '/forgot-password/verify-otp',
  otpLimiter,
  asyncHandler(async (req, res) => {
    const { channel, identifier, otp } = verifyOtpSchema.parse(req.body);
    const normalizedId = channel === 'email' ? identifier.toLowerCase() : normalizePhone(identifier);

    const record = await verifyIssuedOtp({
      identifier: normalizedId,
      channel,
      purpose: 'password_reset',
      otp,
    });

    const resetToken = signPurposeToken(
      {
        purpose: 'password_reset',
        userId: String(record.userId),
        identifier: normalizedId,
      },
      '15m'
    );

    res.json({
      success: true,
      message: 'OTP verified successfully.',
      resetToken,
    });
  })
);

router.post(
  '/forgot-password/reset',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { resetToken, newPassword } = resetPasswordSchema.parse(req.body);

    let decoded;
    try {
      decoded = verifyToken(resetToken);
    } catch {
      throw new AppError('Password reset session expired. Please verify your OTP again.', 400, 'RESET_TOKEN_INVALID');
    }

    if (decoded.purpose !== 'password_reset' || !decoded.userId) {
      throw new AppError('Invalid reset token.', 400, 'RESET_TOKEN_INVALID');
    }

    const user = await User.findById(decoded.userId).select('+passwordHash');
    if (!user) {
      throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({
      success: true,
      message: 'Your password has been reset successfully. You can now log in.',
    });
  })
);

export default router;
