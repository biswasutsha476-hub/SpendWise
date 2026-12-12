import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });
}

const parseOrigins = () => {
  const defaults = [
    'http://localhost:5173',
    'http://localhost:4173',
    'http://127.0.0.1:5173',
    'https://spend-wise-gold-omega.vercel.app',
  ];
  const configured = (process.env.CLIENT_URL || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return Array.from(new Set([...configured, ...defaults]));
};

export const env = {
  port: Number(process.env.PORT) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (
    process.env.CLIENT_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://spend-wise-gold-omega.vercel.app'
      : 'http://localhost:5173')
  )
    .split(',')[0]
    .trim()
    .replace(/\/+$/, ''),
  allowedOrigins: parseOrigins(),
  serverUrl: (process.env.SERVER_URL || '').trim().replace(/\/+$/, ''),

  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  githubClientId: process.env.GITHUB_CLIENT_ID || '',
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET || '',

  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'SpendWise <onboarding@resend.dev>',

  smsProvider: (process.env.SMS_PROVIDER || '').toLowerCase(),
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || '',
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
  msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
  msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',

  openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
  openrouterModel: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash-lite',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

export const getProviderFlags = () => {
  const hasTwilio = Boolean(env.twilioAccountSid && env.twilioAuthToken && env.twilioPhoneNumber);
  const hasMsg91 = Boolean(env.msg91AuthKey && env.msg91TemplateId);
  let activeSmsProvider = null;
  if (env.smsProvider === 'msg91' && hasMsg91) {
    activeSmsProvider = 'msg91';
  } else if (env.smsProvider === 'twilio' && hasTwilio) {
    activeSmsProvider = 'twilio';
  } else if (hasTwilio) {
    activeSmsProvider = 'twilio';
  } else if (hasMsg91) {
    activeSmsProvider = 'msg91';
  }

  return {
    google: Boolean(env.googleClientId && env.googleClientSecret),
    github: Boolean(env.githubClientId && env.githubClientSecret),
    emailOtp: Boolean(env.resendApiKey),
    smsOtp: Boolean(activeSmsProvider),
    smsProvider: activeSmsProvider,
    aiAdvisor: Boolean(env.openrouterApiKey || env.geminiApiKey),
  };
};
