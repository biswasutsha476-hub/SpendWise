import crypto from 'crypto';
import { env, getProviderFlags } from '../config/env.js';
import { OtpToken } from '../models/OtpToken.js';
import { AppError } from '../utils/errors.js';

const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

const hashOtp = (otp) => {
  const secret = env.jwtSecret || 'spendwise_otp_fallback_hmac';
  return crypto.createHmac('sha256', secret).update(String(otp)).digest('hex');
};

export const generateSixDigitOtp = () => {
  return String(crypto.randomInt(100000, 1000000));
};

export const sendEmailOtp = async ({ email, otp, purpose = 'password_reset', fullName = 'SpendWise User' }) => {
  if (!env.resendApiKey) {
    throw new AppError(
      'Email OTP delivery is not configured yet. Please configure RESEND_API_KEY and RESEND_FROM_EMAIL on the server.',
      503,
      'EMAIL_PROVIDER_NOT_CONFIGURED',
      { requiredEnv: ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'] }
    );
  }

  const subject =
    purpose === 'email_change'
      ? 'Verify your new SpendWise email address'
      : 'Your SpendWise password reset OTP';

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #130b2e; color: #f8fafc; padding: 32px; border-radius: 16px;">
      <h2 style="margin: 0 0 8px; color: #c4b5fd;">SpendWise</h2>
      <p style="margin: 0 0 20px; color: #cbd5e1; font-size: 14px;">Smart Financial Management System</p>
      <p style="font-size: 15px; line-height: 1.6;">Hi ${fullName},</p>
      <p style="font-size: 15px; line-height: 1.6;">Use the verification code below to ${
        purpose === 'email_change' ? 'verify your new email address' : 'reset your SpendWise password'
      }:</p>
      <div style="margin: 24px 0; padding: 18px; background: rgba(139, 92, 246, 0.18); border: 1px solid rgba(167, 139, 250, 0.45); border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #ffffff;">${otp}</span>
      </div>
      <p style="font-size: 13px; color: #94a3b8;">This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you did not request this, you can safely ignore this email.</p>
    </div>
  `;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.resendFromEmail,
      to: [email],
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    console.error('[Resend Error]', response.status, errJson || 'Unknown error');
    const detail = errJson?.message
      ? `Resend email error: ${errJson.message}`
      : 'Unable to send OTP email via Resend. Please verify your Resend API key and sender domain.';
    throw new AppError(detail, 502, 'EMAIL_DELIVERY_FAILED');
  }
};

export const sendSmsOtp = async ({ phone, otp }) => {
  const { smsProvider } = getProviderFlags();

  if (!smsProvider) {
    throw new AppError(
      'SMS OTP delivery is not configured yet. Please configure Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER) or MSG91 (MSG91_AUTH_KEY, MSG91_TEMPLATE_ID).',
      503,
      'SMS_PROVIDER_NOT_CONFIGURED',
      {
        requiredEnvOptions: {
          twilio: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'],
          msg91: ['MSG91_AUTH_KEY', 'MSG91_TEMPLATE_ID'],
        },
      }
    );
  }

  if (smsProvider === 'twilio') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.twilioAccountSid)}/Messages.json`;
    const auth = Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString('base64');
    const body = new URLSearchParams({
      To: phone,
      From: env.twilioPhoneNumber,
      Body: `Your SpendWise verification code is ${otp}. Valid for ${OTP_EXPIRY_MINUTES} minutes. Do not share this code.`,
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errJson = await response.json().catch(() => null);
      console.error('[Twilio Error]', response.status, errJson || 'Unknown error');
      const detail = errJson?.message
        ? `Twilio SMS error: ${errJson.message}`
        : 'Failed to deliver SMS OTP via Twilio. Please ensure the phone number includes a valid country code (e.g., +91... or +1...).';
      throw new AppError(detail, 502, 'SMS_DELIVERY_FAILED');
    }
    return;
  }

  if (smsProvider === 'msg91') {
    const cleanPhone = phone.replace(/^\+/, '');
    const response = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: env.msg91AuthKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: env.msg91TemplateId,
        mobile: cleanPhone,
        otp,
        otp_expiry: OTP_EXPIRY_MINUTES,
      }),
    });

    const resData = await response.json().catch(() => ({}));
    if (!response.ok || resData?.type === 'error') {
      console.error('[MSG91 Error]', response.status, resData);
      throw new AppError(
        resData?.message
          ? `MSG91 SMS error: ${resData.message}`
          : 'Failed to deliver SMS OTP via MSG91.',
        502,
        'SMS_DELIVERY_FAILED'
      );
    }
  }
};

export const issueAndDeliverOtp = async ({
  identifier,
  channel,
  purpose,
  userId = null,
  pendingValue = null,
  fullName = 'SpendWise User',
  deliveryOverride = null,
}) => {
  const now = new Date();
  const existing = await OtpToken.findOne({
    identifier,
    channel,
    purpose,
    used: false,
    expiresAt: { $gt: now },
  }).sort({ createdAt: -1 });

  if (existing && existing.resendAvailableAt > now) {
    const secondsLeft = Math.ceil((existing.resendAvailableAt.getTime() - now.getTime()) / 1000);
    throw new AppError(
      `Please wait ${secondsLeft} seconds before requesting another OTP.`,
      429,
      'OTP_COOLDOWN',
      { retryAfterSeconds: secondsLeft }
    );
  }

  const otp = generateSixDigitOtp();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);
  const resendAvailableAt = new Date(now.getTime() + RESEND_COOLDOWN_SECONDS * 1000);

  if (deliveryOverride) {
    await deliveryOverride({ identifier, otp, channel, purpose, fullName });
  } else if (channel === 'email') {
    await sendEmailOtp({ email: identifier, otp, purpose, fullName });
  } else {
    await sendSmsOtp({ phone: identifier, otp });
  }

  await OtpToken.updateMany(
    { identifier, channel, purpose, used: false },
    { $set: { used: true } }
  );

  await OtpToken.create({
    identifier,
    channel,
    purpose,
    userId,
    pendingValue,
    otpHash: hashOtp(otp),
    expiresAt,
    resendAvailableAt,
  });

  return {
    expiresInMinutes: OTP_EXPIRY_MINUTES,
    resendCooldownSeconds: RESEND_COOLDOWN_SECONDS,
  };
};

export const verifyIssuedOtp = async ({ identifier, channel, purpose, otp }) => {
  const now = new Date();
  const record = await OtpToken.findOne({
    identifier,
    channel,
    purpose,
    used: false,
  }).sort({ createdAt: -1 });

  if (!record) {
    throw new AppError('No active OTP found. Please request a new code.', 400, 'OTP_NOT_FOUND');
  }

  if (record.expiresAt <= now) {
    record.used = true;
    await record.save();
    throw new AppError('This OTP has expired. Please request a new code.', 400, 'OTP_EXPIRED');
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    record.used = true;
    await record.save();
    throw new AppError('Too many failed attempts. Please request a new OTP.', 429, 'OTP_MAX_ATTEMPTS');
  }

  const submittedHash = hashOtp(String(otp).trim());
  const isMatch = crypto.timingSafeEqual(Buffer.from(submittedHash), Buffer.from(record.otpHash));

  if (!isMatch) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);
    throw new AppError(
      remaining > 0 ? `Invalid OTP. ${remaining} attempt(s) remaining.` : 'Invalid OTP. Maximum attempts reached.',
      400,
      'OTP_INVALID'
    );
  }

  record.used = true;
  await record.save();
  return record;
};
