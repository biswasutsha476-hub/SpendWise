import mongoose from 'mongoose';

const otpTokenSchema = new mongoose.Schema(
  {
    identifier: {
      type: String,
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ['email', 'sms'],
      required: true,
    },
    purpose: {
      type: String,
      enum: ['password_reset', 'email_change'],
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pendingValue: {
      type: String,
      default: null,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    resendAvailableAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    used: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

otpTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });

export const OtpToken = mongoose.model('OtpToken', otpTokenSchema);
