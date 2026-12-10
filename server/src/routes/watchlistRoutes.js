import { Router } from 'express';
import { watchlistController } from '../controllers/watchlistController.js';
import { authenticateRequired } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { addWatchlistItemSchema, createWatchlistSchema } from '../validators/watchlistValidators.js';

export function createWatchlistRouter() {
  const router = Router();
  router.use(authenticateRequired);
  router.get('/', watchlistController.list);
  router.post('/', validateBody(createWatchlistSchema), watchlistController.create);
  router.post('/:id/items', validateBody(addWatchlistItemSchema), watchlistController.addItem);
  router.delete('/:id/items/:itemId', watchlistController.removeItem);
  router.delete('/:id', watchlistController.removeWatchlist);
  return router;
}

export function createPortfolioRouter() {
  const router = Router();
  router.use(authenticateRequired);
  router.get('/', watchlistController.getPortfolio);
  router.post('/snapshots', watchlistController.savePortfolioSnapshot);
  return router;
}
