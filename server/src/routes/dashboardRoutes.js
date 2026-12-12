import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getAnalyticsData, getDashboardSummary } from '../services/financeService.js';
import { asyncHandler } from '../utils/errors.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const summary = await getDashboardSummary(req.user, {
      month: req.query.month,
      year: req.query.year,
    });

    res.json({
      success: true,
      ...summary,
    });
  })
);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const analytics = await getAnalyticsData(req.user, {
      range: String(req.query.range || '6m'),
      startDate: req.query.startDate ? String(req.query.startDate) : undefined,
      endDate: req.query.endDate ? String(req.query.endDate) : undefined,
    });

    res.json({
      success: true,
      ...analytics,
    });
  })
);

export default router;
