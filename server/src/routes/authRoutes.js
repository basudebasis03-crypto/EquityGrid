import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authenticateOptional, authenticateRequired } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/authValidators.js';

const router = Router();

router.get('/csrf', authController.getCsrf);
router.post('/register', authRateLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authRateLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', authRateLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.get('/session', authenticateOptional, authController.session);
router.get('/me', authenticateRequired, authController.me);
router.post('/resend-verification', authRateLimiter, validateBody(resendVerificationSchema), authController.resendVerification);
router.post('/verify-email', authRateLimiter, validateBody(verifyEmailSchema), authController.verifyEmail);
router.post('/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), authController.resetPassword);
router.get('/google/status', authController.googleOAuthStatus);

export default router;
