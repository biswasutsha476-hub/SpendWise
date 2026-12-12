import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { chatWithAdvisor, getAdvisorInsightsForUser } from '../services/advisorService.js';
import { asyncHandler } from '../utils/errors.js';

const router = express.Router();
router.use(requireAuth);

router.get(
  '/insights',
  asyncHandler(async (req, res) => {
    const insights = await getAdvisorInsightsForUser(req.user);
    res.json({
      success: true,
      ...insights,
    });
  })
);

router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      message: z.string().trim().min(1, 'Please enter a message').max(1200),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string().max(2000),
          })
        )
        .max(12)
        .optional()
        .default([]),
    });

    const { message, history } = schema.parse(req.body);
    const result = await chatWithAdvisor(req.user, { message, history });

    res.json({
      success: true,
      ...result,
    });
  })
);

export default router;
