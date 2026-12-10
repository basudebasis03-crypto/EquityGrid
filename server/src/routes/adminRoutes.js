import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { authenticateRequired } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticateRequired, requireRole(['ADMIN']));
router.get('/users', adminController.listUsers);
router.get('/metrics', adminController.getMetrics);

export default router;
