import mongoose from 'mongoose';

export const TRANSACTION_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Salary',
  'Freelance',
  'Pocket Money',
  'Scholarship',
  'Family Support',
  'Investment',
  'Other',
];

export const PAYMENT_METHODS = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Wallet',
  'Other',
];

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    category: {
      type: String,
      required: true,
      enum: TRANSACTION_CATEGORIES,
    },
    type: {
      type: String,
      required: true,
      enum: ['income', 'expense'],
    },
    date: {
      type: Date,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'UPI',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, category: 1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
