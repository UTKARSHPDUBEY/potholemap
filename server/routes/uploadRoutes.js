import { Router } from 'express';
import { RATE_LIMITS, ROLES } from '../config/constants.js';
import * as uploadController from '../controllers/uploadController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { signUploadSchema } from '../validators/uploadValidators.js';

const router = Router();
const uploadSignLimiter = createRateLimiter(RATE_LIMITS.UPLOAD_SIGN);

router.post(
  '/sign',
  authMiddleware,
  requireRole(ROLES.CITIZEN, ROLES.ADMIN),
  uploadSignLimiter,
  validateBody(signUploadSchema),
  uploadController.signUpload
);

export default router;
