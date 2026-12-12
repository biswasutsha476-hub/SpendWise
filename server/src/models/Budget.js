import mongoose from 'mongoose';
import { TRANSACTION_CATEGORIES } from './Transaction.js';

export const BUDGET_CATEGORIES = ['Overall', ...TRANSACTION_CATEGORIES];

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
    category: {
      type: String,
      required: true,
      enum: BUDGET_CATEGORIES,
      default: 'Overall',
    },
    limitAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    warningThreshold: {
      type: Number,
      min: 10,
      max: 100,
      default: 80,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

budgetSchema.index({ userId: 1, year: 1, month: 1, category: 1 }, { unique: true });

export const Budget = mongoose.model('Budget', budgetSchema);
