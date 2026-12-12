import mongoose from 'mongoose';

const oauthExchangeSchema = new mongoose.Schema(
  {
    codeHash: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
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

oauthExchangeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 300 });

export const OAuthExchange = mongoose.model('OAuthExchange', oauthExchangeSchema);
