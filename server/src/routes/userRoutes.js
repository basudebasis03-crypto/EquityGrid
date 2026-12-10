import { Router } from 'express';
import { userController } from '../controllers/userController.js';
import { authenticateRequired } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { changePasswordSchema } from '../validators/authValidators.js';
import { updatePreferencesSchema, updateProfileSchema } from '../validators/userValidators.js';

const router = Router();

router.use(authenticateRequired);
router.get('/', userController.getProfile);
router.patch('/', validateBody(updateProfileSchema), userController.updateProfile);
router.patch('/preferences', validateBody(updatePreferencesSchema), userController.updatePreferences);
router.post('/change-password', validateBody(changePasswordSchema), userController.changePassword);
router.delete('/', userController.deleteAccount);

export default router;
