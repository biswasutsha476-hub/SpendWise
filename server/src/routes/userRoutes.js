import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { otpLimiter } from '../middleware/rateLimit.js';
import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { OtpToken } from '../models/OtpToken.js';
import { OAuthExchange } from '../models/OAuthExchange.js';
import { issueAndDeliverOtp, verifyIssuedOtp } from '../services/otpService.js';
import { generateFinancialReportPdf } from '../services/pdfExportService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { normalizePhone } from '../utils/sanitize.js';

const router = express.Router();

router.use(requireAuth);

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(7, 'Valid phone number required').max(20),
  age: z.coerce.number().int().min(13).max(120),
  gender: z.enum(['', 'Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other']).optional().default(''),
  schoolName: z.string().trim().min(2, 'College/school name is required').max(140),
  courseDepartment: z.string().trim().min(2, 'Course/department is required').max(120),
  educationLevel: z.string().trim().min(2, 'Education level is required').max(80),
  academicYear: z.string().trim().min(1, 'Academic year is required').max(50),
  semester: z.string().trim().min(1, 'Semester is required').max(50),
  monthlyIncome: z.coerce.number().min(0),
  incomeSource: z.string().trim().min(2).max(80),
  familySupport: z.coerce.number().min(0),
  expectedMonthlyExpenses: z.coerce.number().min(0).optional().default(0),
  initialSavings: z.coerce.number().min(0),
  monthlySavingsTarget: z.coerce.number().min(0),
  savingsGoal: z.string().trim().min(2).max(140),
  targetAmount: z.coerce.number().min(0),
  targetDate: z.string().optional().nullable(),
});

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    res.json({
      success: true,
      user: req.user.toSafeObject(),
    });
  })
);

router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const parsed = profileUpdateSchema.parse(req.body);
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
    user.targetDate = parsed.targetDate && !Number.isNaN(Date.parse(parsed.targetDate))
      ? new Date(parsed.targetDate)
      : user.targetDate;
    user.onboardingCompleted = true;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  })
);

// Email change with real Email OTP verification
router.post(
  '/email/request-change',
  otpLimiter,
  asyncHandler(async (req, res) => {
    const { newEmail } = z
      .object({ newEmail: z.string().trim().email('Please provide a valid email address').toLowerCase() })
      .parse(req.body);

    if (newEmail === req.user.email) {
      throw new AppError('This is already your current email address.', 400, 'SAME_EMAIL');
    }

    const existing = await User.findOne({ email: newEmail });
    if (existing) {
      throw new AppError('This email address is already registered to another account.', 409, 'EMAIL_EXISTS');
    }

    const delivery = await issueAndDeliverOtp({
      identifier: newEmail,
      channel: 'email',
      purpose: 'email_change',
      userId: req.user._id,
      pendingValue: newEmail,
      fullName: req.user.fullName,
    });

    res.json({
      success: true,
      message: `Verification OTP sent to ${newEmail}.`,
      ...delivery,
    });
  })
);

router.post(
  '/email/verify-change',
  otpLimiter,
  asyncHandler(async (req, res) => {
    const { newEmail, otp } = z
      .object({
        newEmail: z.string().trim().email().toLowerCase(),
        otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
      })
      .parse(req.body);

    const record = await verifyIssuedOtp({
      identifier: newEmail,
      channel: 'email',
      purpose: 'email_change',
      otp,
    });

    if (String(record.userId) !== String(req.user._id)) {
      throw new AppError('Verification session mismatch.', 403, 'FORBIDDEN');
    }

    const existing = await User.findOne({ email: newEmail });
    if (existing) {
      throw new AppError('This email address is already in use.', 409, 'EMAIL_EXISTS');
    }

    req.user.email = newEmail;
    await req.user.save();

    res.json({
      success: true,
      message: 'Email address verified and updated.',
      user: req.user.toSafeObject(),
    });
  })
);

router.patch(
  '/savings-target',
  asyncHandler(async (req, res) => {
    const { monthlySavingsTarget } = z
      .object({
        monthlySavingsTarget: z.coerce
          .number({ invalid_type_error: 'Monthly savings target must be a valid number' })
          .finite('Monthly savings target must be a valid number')
          .min(0, 'Monthly savings target cannot be negative'),
      })
      .parse(req.body);

    req.user.monthlySavingsTarget = Math.round(monthlySavingsTarget * 100) / 100;
    await req.user.save();

    res.json({
      success: true,
      message: 'Monthly savings target updated.',
      monthlySavingsTarget: req.user.monthlySavingsTarget,
      user: req.user.toSafeObject(),
    });
  })
);

router.patch(
  '/settings',
  asyncHandler(async (req, res) => {
    const parsed = z
      .object({
        currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD']).optional(),
        theme: z.enum(['lavender', 'midnight', 'system']).optional(),
        notifications: z
          .object({
            budgetWarnings: z.boolean().optional(),
            savingsMilestones: z.boolean().optional(),
            monthlySummary: z.boolean().optional(),
          })
          .optional(),
      })
      .parse(req.body);

    if (parsed.currency) req.user.currency = parsed.currency;
    if (parsed.theme) req.user.theme = parsed.theme;
    if (parsed.notifications) {
      req.user.notifications = {
        ...req.user.notifications,
        ...parsed.notifications,
      };
    }

    await req.user.save();

    res.json({
      success: true,
      message: 'Settings saved successfully.',
      user: req.user.toSafeObject(),
    });
  })
);

router.patch(
  '/password',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      currentPassword: z.string().optional().default(''),
      newPassword: z.string().min(8, 'New password must be at least 8 characters long').max(128),
    });
    const { currentPassword, newPassword } = schema.parse(req.body);

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (user.passwordHash) {
      if (!currentPassword) {
        throw new AppError('Please enter your current password.', 400, 'CURRENT_PASSWORD_REQUIRED');
      }
      const match = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!match) {
        throw new AppError('Current password is incorrect.', 401, 'WRONG_CURRENT_PASSWORD');
      }
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
      user: user.toSafeObject(),
    });
  })
);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId: req.userId }).sort({ date: -1 }).lean(),
      Budget.find({ userId: req.userId }).sort({ year: -1, month: -1 }).lean(),
    ]);

    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      profile: req.user.toSafeObject(),
      transactions,
      budgets,
    });
  })
);

router.get(
  '/export/pdf',
  asyncHandler(async (req, res) => {
    const [transactions, budgets] = await Promise.all([
      Transaction.find({ userId: req.userId }).sort({ date: -1 }).lean(),
      Budget.find({ userId: req.userId }).sort({ year: -1, month: -1 }).lean(),
    ]);

    const pdfBuffer = await generateFinancialReportPdf({
      user: req.user.toSafeObject(),
      transactions,
      budgets,
    });

    const fileDate = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="spendwise-financial-report-${fileDate}.pdf"`
    );
    res.send(pdfBuffer);
  })
);

router.delete(
  '/account',
  asyncHandler(async (req, res) => {
    const { password, confirmText } = z
      .object({
        password: z.string().optional().default(''),
        confirmText: z.string().optional().default(''),
      })
      .parse(req.body || {});

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (user.passwordHash) {
      if (!password) {
        throw new AppError('Please enter your password to delete your account.', 400, 'PASSWORD_REQUIRED');
      }
      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match) {
        throw new AppError('Incorrect password.', 401, 'WRONG_PASSWORD');
      }
    } else if (confirmText !== 'DELETE') {
      throw new AppError('Type DELETE to confirm account deletion.', 400, 'CONFIRMATION_REQUIRED');
    }

    await Promise.all([
      Transaction.deleteMany({ userId: req.userId }),
      Budget.deleteMany({ userId: req.userId }),
      OtpToken.deleteMany({ userId: req.userId }),
      OAuthExchange.deleteMany({ userId: req.userId }),
      User.deleteOne({ _id: req.userId }),
    ]);

    res.json({
      success: true,
      message: 'Account and all associated financial data permanently deleted.',
    });
  })
);

export default router;
