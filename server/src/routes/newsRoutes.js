import { Router } from 'express';
import { newsController } from '../controllers/newsController.js';
import { authenticateRequired } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', newsController.list);
// Static saved routes MUST stay above dynamic /:id routes
router.get('/saved', authenticateRequired, newsController.listSaved);
router.post('/saved', authenticateRequired, newsController.saveArticle);
router.delete('/saved/:articleId', authenticateRequired, newsController.removeSaved);

router.get('/:id', newsController.getById);
router.get('/:id/research', newsController.getResearch);
router.get('/:id/related', newsController.getRelated);
router.post('/:id/ask', authenticateRequired, newsController.askAssistant);
router.post('/:id/bookmark', authenticateRequired, newsController.bookmarkById);

export default router;