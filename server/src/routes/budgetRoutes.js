import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { BUDGET_CATEGORIES, Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = express.Router();
router.use(requireAuth);

const createBudgetSchema = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
  category: z.enum(BUDGET_CATEGORIES).default('Overall'),
  limitAmount: z.coerce.number().positive('Budget amount must be greater than 0').finite(),
  warningThreshold: z.coerce.number().int().min(10).max(100).optional().default(80),
  notes: z.string().trim().max(240).optional().default(''),
});

const updateBudgetSchema = z.object({
  limitAmount: z.coerce.number().positive('Budget amount must be greater than 0').finite(),
  warningThreshold: z.coerce.number().int().min(10).max(100).optional().default(80),
  notes: z.string().trim().max(240).optional().default(''),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const month = Number(req.query.month) || now.getUTCMonth() + 1;
    const year = Number(req.query.year) || now.getUTCFullYear();

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    const userObjectId = new mongoose.Types.ObjectId(req.userId);
    const [budgets, categorySpendAgg] = await Promise.all([
      Budget.find({ userId: req.userId, month, year }).sort({ category: 1 }).lean(),
      Transaction.aggregate([
        {
          $match: {
            userId: userObjectId,
            type: 'expense',
            date: { $gte: start, $lt: end },
          },
        },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const spendByCat = {};
    let totalMonthlyExpenses = 0;
    for (const row of categorySpendAgg) {
      const val = Math.round(row.total * 100) / 100;
      spendByCat[row._id] = val;
      totalMonthlyExpenses += val;
    }
    totalMonthlyExpenses = Math.round(totalMonthlyExpenses * 100) / 100;

    const enriched = budgets.map((b) => {
      const spent = b.category === 'Overall' ? totalMonthlyExpenses : spendByCat[b.category] || 0;
      const remaining = Math.round((b.limitAmount - spent) * 100) / 100;
      const percent = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
      let status = 'healthy';
      if (percent >= 100) status = 'exceeded';
      else if (percent >= (b.warningThreshold || 80)) status = 'warning';

      return {
        ...b,
        spent,
        remaining,
        percent,
        status,
      };
    });

    res.json({
      success: true,
      month,
      year,
      totalMonthlyExpenses,
      budgets: enriched,
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createBudgetSchema.parse(req.body);

    const existing = await Budget.findOne({
      userId: req.userId,
      month: parsed.month,
      year: parsed.year,
      category: parsed.category,
    });

    if (existing) {
      throw new AppError(
        `A ${parsed.category} budget already exists for ${parsed.month}/${parsed.year}. Edit the existing budget instead.`,
        409,
        'BUDGET_EXISTS'
      );
    }

    const budget = await Budget.create({
      userId: req.userId,
      month: parsed.month,
      year: parsed.year,
      category: parsed.category,
      limitAmount: Math.round(parsed.limitAmount * 100) / 100,
      warningThreshold: parsed.warningThreshold,
      notes: parsed.notes || '',
    });

    res.status(201).json({
      success: true,
      message: 'Budget created successfully.',
      budget,
    });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = updateBudgetSchema.parse(req.body);

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      {
        $set: {
          limitAmount: Math.round(parsed.limitAmount * 100) / 100,
          warningThreshold: parsed.warningThreshold,
          notes: parsed.notes || '',
        },
      },
      { new: true, runValidators: true }
    );

    if (!budget) {
      throw new AppError('Budget not found.', 404, 'BUDGET_NOT_FOUND');
    }

    res.json({
      success: true,
      message: 'Budget updated successfully.',
      budget,
    });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!deleted) {
      throw new AppError('Budget not found.', 404, 'BUDGET_NOT_FOUND');
    }

    res.json({
      success: true,
      message: 'Budget deleted successfully.',
    });
  })
);

export default router;
