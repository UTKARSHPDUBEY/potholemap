import { Router } from 'express';
import { RATE_LIMITS, ROLES } from '../config/constants.js';
import * as reportController from '../controllers/reportController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validateBody, validateQuery } from '../middleware/validateMiddleware.js';
import {
  createReportSchema,
  listReportsQuerySchema,
  nearbyQuerySchema,
  statsQuerySchema,
  updateStatusSchema,
} from '../validators/reportValidators.js';

const router = Router();
const reportCreateLimiter = createRateLimiter(RATE_LIMITS.REPORT_CREATE);

// Fixed paths must be declared BEFORE /:id
router.get('/nearby', validateQuery(nearbyQuerySchema), reportController.getNearbyReports);
router.get(
  '/stats',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validateQuery(statsQuerySchema),
  reportController.getStats
);

router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.CITIZEN),
  reportCreateLimiter,
  validateBody(createReportSchema),
  reportController.createReport
);

router.get('/', validateQuery(listReportsQuerySchema), reportController.listReports);
router.get('/:id', reportController.getReportById);

router.patch(
  '/:id/status',
  authMiddleware,
  requireRole(ROLES.ADMIN),
  validateBody(updateStatusSchema),
  reportController.updateStatus
);

router.post(
  '/:id/upvote',
  authMiddleware,
  requireRole(ROLES.CITIZEN),
  reportController.upvoteReport
);

router.delete('/:id', authMiddleware, requireRole(ROLES.ADMIN), reportController.deleteReport);

export default router;
