import { watchlistService } from '../services/watchlistService.js';

export const watchlistController = {
  async list(req, res, next) {
    try {
      const watchlists = await watchlistService.listWatchlists(req.user.id);
      res.json({ success: true, data: { watchlists } });
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const watchlist = await watchlistService.createWatchlist(req.user.id, req.validatedBody);
      res.status(201).json({ success: true, data: { watchlist } });
    } catch (err) {
      next(err);
    }
  },

  async addItem(req, res, next) {
    try {
      const item = await watchlistService.addItem(req.user.id, req.params.id, req.validatedBody);
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  },

  async removeItem(req, res, next) {
    try {
      const result = await watchlistService.removeItem(req.user.id, req.params.id, req.params.itemId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async removeWatchlist(req, res, next) {
    try {
      const result = await watchlistService.deleteWatchlist(req.user.id, req.params.id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async getPortfolio(req, res, next) {
    try {
      const data = await watchlistService.getPortfolioOverview(req.user.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async savePortfolioSnapshot(req, res, next) {
    try {
      const snapshot = await watchlistService.savePortfolioSnapshot(req.user.id, req.body);
      res.status(201).json({ success: true, data: { snapshot } });
    } catch (err) {
      next(err);
    }
  },
};
