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
} from '../validators/reportValidators.js';

const router = Router();
const reportCreateLimiter = createRateLimiter(RATE_LIMITS.REPORT_CREATE);

// Fixed paths must be declared BEFORE /:id
router.get('/nearby', validateQuery(nearbyQuerySchema), reportController.getNearbyReports);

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

export default router;
