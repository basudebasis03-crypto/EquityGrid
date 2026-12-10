import { marketService } from '../services/marketService.js';

export const marketController = {
  async getOverview(req, res, next) {
    try {
      const data = await marketService.getMarketOverview({
        search: req.query.q || '',
        exchange: req.query.exchange || '',
        market: req.query.market || '',
        sector: req.query.sector || '',
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getStockHistory(req, res, next) {
    try {
      const data = await marketService.getStockHistory(req.params.symbol, req.query.timeframe || '1Y');
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async searchCompanies(req, res, next) {
    try {
      const data = await marketService.searchCompanies(req.query.q || '');
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getStock(req, res, next) {
    try {
      const data = await marketService.getStockDetail(req.params.symbol);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getFilings(req, res, next) {
    try {
      const data = await marketService.getCompanyFilings(req.params.symbol);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async getFinancials(req, res, next) {
    try {
      const data = await marketService.getCompanyFinancials(req.params.symbol);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  async compareCompanies(req, res, next) {
    try {
      const tickers = String(req.query.tickers || 'AAPL,SAP')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const companies = await marketService.compareCompanies(tickers);
      res.json({ success: true, data: { companies } });
    } catch (err) {
      next(err);
    }
  },

  async getMacro(req, res, next) {
    try {
      const data = await marketService.getMacroIndicators();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },

  getDataSources(_req, res) {
    res.json({ success: true, data: { sources: marketService.getDataSourcesCatalog() } });
  },
};
