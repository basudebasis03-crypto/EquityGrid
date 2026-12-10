import { Router } from 'express';
import { researchController } from '../controllers/researchController.js';
import { authenticateOptional, authenticateRequired } from '../middleware/authMiddleware.js';
import { aiResearchRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { researchQuerySchema } from '../validators/researchValidators.js';

const router = Router();

router.post('/', aiResearchRateLimiter, authenticateOptional, validateBody(researchQuerySchema), researchController.run);
router.post('/analyze', aiResearchRateLimiter, authenticateOptional, validateBody(researchQuerySchema), researchController.run);
router.post('/forecast', researchController.forecast);
router.get('/sessions', authenticateRequired, researchController.listSessions);
router.get('/history', authenticateRequired, researchController.listSessions);
router.get('/report/:id', authenticateRequired, researchController.getReport);
router.get('/guidance', researchController.getGuidance);

export default router;
