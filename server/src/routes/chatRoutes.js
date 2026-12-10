import { Router } from 'express';
import multer from 'multer';
import { chatController } from '../controllers/chatController.js';
import { authenticateOptional, authenticateRequired } from '../middleware/authMiddleware.js';
import { aiResearchRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { researchQuerySchema } from '../validators/researchValidators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024,
    files: 1,
  },
});

const router = Router();

router.post(
  '/message',
  aiResearchRateLimiter,
  authenticateOptional,
  validateBody(researchQuerySchema),
  chatController.sendMessage
);
router.get('/history', authenticateRequired, chatController.history);
router.post('/upload-image', authenticateOptional, upload.single('image'), chatController.uploadImage);
router.post('/upload-document', authenticateOptional, upload.single('document'), chatController.uploadDocument);
router.post('/analyze-image', aiResearchRateLimiter, authenticateOptional, chatController.analyzeImage);
router.delete('/attachments/:id', authenticateOptional, chatController.deleteAttachment);

export default router;
