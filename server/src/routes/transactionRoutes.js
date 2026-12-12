import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import {
  PAYMENT_METHODS,
  TRANSACTION_CATEGORIES,
  Transaction,
} from '../models/Transaction.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/sanitize.js';

const router = express.Router();
router.use(requireAuth);

const transactionSchema = z.object({
  title: z.string().trim().min(1, 'Transaction title is required').max(120),
  amount: z.coerce.number().positive('Amount must be greater than 0').finite(),
  category: z.enum(TRANSACTION_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid category' }),
  }),
  type: z.enum(['income', 'expense'], {
    errorMap: () => ({ message: 'Transaction type must be income or expense' }),
  }),
  date: z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid date'),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('UPI'),
  description: z.string().trim().max(500).optional().default(''),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      search = '',
      type = '',
      category = '',
      paymentMethod = '',
      startDate = '',
      endDate = '',
      month = '',
      year = '',
      sort = 'date_desc',
      page = '1',
      limit = '50',
    } = req.query;

    const filter = { userId: req.userId };

    if (type === 'income' || type === 'expense') {
      filter.type = type;
    }

    if (category && TRANSACTION_CATEGORIES.includes(String(category))) {
      filter.category = String(category);
    }

    if (paymentMethod && PAYMENT_METHODS.includes(String(paymentMethod))) {
      filter.paymentMethod = String(paymentMethod);
    }

    if (month && year) {
      const m = Number(month);
      const y = Number(year);
      if (m >= 1 && m <= 12 && y >= 2000 && y <= 2100) {
        filter.date = {
          $gte: new Date(Date.UTC(y, m - 1, 1)),
          $lt: new Date(Date.UTC(y, m, 1)),
        };
      }
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate && !Number.isNaN(Date.parse(String(startDate)))) {
        filter.date.$gte = new Date(String(startDate));
      }
      if (endDate && !Number.isNaN(Date.parse(String(endDate)))) {
        const end = new Date(String(endDate));
        end.setUTCHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
      if (Object.keys(filter.date).length === 0) {
        delete filter.date;
      }
    }

    if (String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { paymentMethod: regex },
      ];
    }

    const sortOptions = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: 1 },
      amount_desc: { amount: -1, date: -1 },
      amount_asc: { amount: 1, date: -1 },
    };
    const sortQuery = sortOptions[String(sort)] || sortOptions.date_desc;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [transactions, totalCount, totalsAgg] = await Promise.all([
      Transaction.find(filter).sort(sortQuery).skip(skip).limit(limitNum).lean(),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
    ]);

    let filteredIncome = 0;
    let filteredExpense = 0;
    for (const row of totalsAgg) {
      if (row._id === 'income') filteredIncome = Math.round(row.total * 100) / 100;
      if (row._id === 'expense') filteredExpense = Math.round(row.total * 100) / 100;
    }

    res.json({
      success: true,
      transactions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
      },
      totals: {
        income: filteredIncome,
        expense: filteredExpense,
        net: Math.round((filteredIncome - filteredExpense) * 100) / 100,
      },
    });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = transactionSchema.parse(req.body);

    const transaction = await Transaction.create({
      userId: req.userId,
      title: parsed.title,
      amount: Math.round(parsed.amount * 100) / 100,
      category: parsed.category,
      type: parsed.type,
      date: new Date(parsed.date),
      paymentMethod: parsed.paymentMethod,
      description: parsed.description || '',
    });

    res.status(201).json({
      success: true,
      message: 'Transaction added successfully.',
      transaction,
    });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = transactionSchema.parse(req.body);

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      {
        $set: {
          title: parsed.title,
          amount: Math.round(parsed.amount * 100) / 100,
          category: parsed.category,
          type: parsed.type,
          date: new Date(parsed.date),
          paymentMethod: parsed.paymentMethod,
          description: parsed.description || '',
        },
      },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
    }

    res.json({
      success: true,
      message: 'Transaction updated successfully.',
      transaction,
    });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!deleted) {
      throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
    }

    res.json({
      success: true,
      message: 'Transaction deleted successfully.',
    });
  })
);

export default router;
