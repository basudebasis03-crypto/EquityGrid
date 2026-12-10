import { newsService } from '../services/newsService.js';
import { parsePagination } from '../utils/pagination.js';

export const newsController = {
  async list(req, res, next) {
    try {
      const { page, limit } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 50 });
      const data = await newsService.listNews({
        search: req.query.q || '',
        market: req.query.market || 'ALL',
        category: req.query.category || 'ALL',
        status: req.query.status || 'ALL',
        source: req.query.source || 'ALL',
        dateRange: req.query.dateRange || 'ALL',
        sort: req.query.sort || 'latest',
        hideFlagged: req.query.hideFlagged === 'true',
        includeLiveOpenFeed: req.query.live !== 'false',
        page,
        limit,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const article = await newsService.getArticleById(req.params.id);
      res.json({ success: true, data: { article } });
    } catch (err) {
      next(err);
    }
  },

  async getResearch(req, res, next) {
    try {
      const data = await newsService.getOrBuildDetailedResearch(req.params.id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getRelated(req, res, next) {
    try {
      const items = await newsService.getRelatedNews(req.params.id);
      res.json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  },

  async askAssistant(req, res, next) {
    try {
      const result = await newsService.askNewsAssistant({
        articleId: req.params.id,
        question: req.body?.question || '',
        history: req.body?.history || [],
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listSaved(req, res, next) {
    try {
      const items = await newsService.listSavedArticles(req.user.id);
      res.json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  },

  async saveArticle(req, res, next) {
    try {
      const saved = await newsService.saveArticle(req.user.id, req.body);
      res.status(201).json({ success: true, data: { saved } });
    } catch (err) {
      next(err);
    }
  },

  async bookmarkById(req, res, next) {
    try {
      const article = await newsService.getArticleById(req.params.id);
      const saved = await newsService.saveArticle(req.user.id, article);
      res.status(201).json({ success: true, data: { saved } });
    } catch (err) {
      next(err);
    }
  },

  async removeSaved(req, res, next) {
    try {
      const removed = await newsService.removeSavedArticle(req.user.id, req.params.articleId);
      res.json({ success: true, data: { removed } });
    } catch (err) {
      next(err);
    }
  },
};