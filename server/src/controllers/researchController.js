import { marketService } from '../services/marketService.js';
import { researchService } from '../services/researchService.js';

export const researchController = {
  async run(req, res, next) {
    try {
      const body = req.validatedBody;
      const result = await researchService.runResearch({
        userId: req.user?.id || null,
        query: body.query,
        ticker: body.ticker,
        comparedTickers: body.comparedTickers,
        sessionId: body.sessionId,
        experienceLevel: body.experienceLevel,
        contextFilings: body.contextFilings,
        attachmentIds: body.attachmentIds,
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
      });

      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async forecast(req, res, next) {
    try {
      const symbol = String(req.body?.symbol || req.body?.ticker || 'AAPL').trim().toUpperCase();
      const history = await marketService.getStockHistory(symbol, '1Y');
      res.json({ success: true, data: history.forecast });
    } catch (err) {
      next(err);
    }
  },

  async getReport(req, res, next) {
    try {
      const report = await researchService.getReportById(req.user.id, req.params.id);
      res.json({ success: true, data: { report } });
    } catch (err) {
      next(err);
    }
  },

  async runLegacy(req, res, next) {
    try {
      const body = req.validatedBody;
      const result = await researchService.runResearch({
        userId: req.user?.id || null,
        query: body.query,
        ticker: body.ticker,
        comparedTickers: body.comparedTickers,
        sessionId: body.sessionId,
        experienceLevel: body.experienceLevel,
        contextFilings: body.contextFilings,
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async listSessions(req, res, next) {
    try {
      const sessions = await researchService.listSessions(req.user.id);
      res.json({ success: true, data: { sessions } });
    } catch (err) {
      next(err);
    }
  },

  getGuidance(req, res) {
    const level = req.query.level || 'BEGINNER';
    res.json({ success: true, data: researchService.getGuidance(level) });
  },

  getAgentsStatus(_req, res) {
    res.json({
      success: true,
      data: {
        ai: researchService.getAiHealth(),
        agents: [
          'DataResearchAgent',
          'BullishAnalystAgent',
          'BearishAnalystAgent',
          'FundamentalAnalysisAgent',
          'RiskAnalysisAgent',
          'NewsSentimentAgent',
          'ResearchJudgeAgent',
        ],
      },
    });
  },
};
