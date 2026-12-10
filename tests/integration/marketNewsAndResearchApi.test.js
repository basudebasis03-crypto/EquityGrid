import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../server/src/app.js';
import { setPrismaForTesting } from '../../server/src/config/prisma.js';

describe('Market, News & AI Research API Integration', () => {
  let app;

  beforeEach(() => {
    setPrismaForTesting(null, false);
    app = createApp();
  });

  it('returns health status and market overview with explicit freshness classification', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);

    const market = await request(app).get('/api/v1/market/overview');
    expect(market.status).toBe(200);
    expect(market.body.data.stocks.length).toBeGreaterThanOrEqual(6);
    expect(market.body.data.stocks[0]).toHaveProperty('freshnessStatus');
    expect(market.body.data.stocks[0]).toHaveProperty('dataProvider');
  });

  it('supports company search, comparison, data-source catalog, and news rumour filtering', async () => {
    const search = await request(app).get('/api/v1/companies/search?q=TCS');
    expect(search.status).toBe(200);
    expect(search.body.data.companies[0].ticker).toBe('TCS');

    const compare = await request(app).get('/api/v1/companies/compare?tickers=AAPL,SAP');
    expect(compare.status).toBe(200);
    expect(compare.body.data.companies).toHaveLength(2);

    const newsFiltered = await request(app).get('/api/v1/news?hideFlagged=true&live=false');
    expect(newsFiltered.status).toBe(200);
    expect(newsFiltered.body.data.items.every((n) => n.verificationStatus !== 'FLAGGED_RUMOUR')).toBe(true);
  });

  it('validates AI research requests and returns structured 503 when LLM key is unconfigured', async () => {
    const badReq = await request(app).post('/api/v1/research').send({});
    expect(badReq.status).toBe(400);

    const prevLlm = process.env.LLM_API_KEY;
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevGroq = process.env.GROQ_API_KEY;
    delete process.env.LLM_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GROQ_API_KEY;

    const unconfiguredReq = await request(app)
      .post('/api/v1/research')
      .send({ query: 'Analyze Apple revenue', ticker: 'AAPL' });
    expect(unconfiguredReq.status).toBe(503);
    expect(unconfiguredReq.body.error.code).toBe('LLM_NOT_CONFIGURED');

    if (prevLlm) process.env.LLM_API_KEY = prevLlm;
    if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
    if (prevGroq) process.env.GROQ_API_KEY = prevGroq;
  });

  it('rejects off-topic non-market chat queries via the stock-market guardrail', async () => {
    const res = await request(app)
      .post('/api/v1/research')
      .send({ query: 'Tell me a funny pizza cooking recipe' });
    expect(res.status).toBe(200);
    expect(res.body.data.isOffTopic).toBe(true);
    expect(res.body.data.guardrailMessage).toMatch(/stock market/i);
  });

  it('serves 10-step researcher guidance curriculum across difficulty levels', async () => {
    const res = await request(app).get('/api/v1/research/guidance?level=INTERMEDIATE');
    expect(res.status).toBe(200);
    expect(res.body.data.level).toBe('INTERMEDIATE');
    expect(res.body.data.steps).toHaveLength(10);
  });

  it('supports /api compatibility alias, EICHERMOT history/backtesting, sector filter, news research details & document uploads', async () => {
    const autoOverview = await request(app).get('/api/market/overview?sector=Automobile');
    expect(autoOverview.status).toBe(200);
    expect(autoOverview.body.data.stocks.some((s) => s.ticker === 'EICHERMOT')).toBe(true);

    const royalSearch = await request(app).get('/api/market/search?q=Royal%20Enfield');
    expect(royalSearch.status).toBe(200);
    expect(royalSearch.body.data.companies[0].ticker).toBe('EICHERMOT');

    const historyRes = await request(app).get('/api/market/history/EICHERMOT?timeframe=1Y');
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.forecast.backtest.available).toBe(true);

    const newsDetail = await request(app).get('/api/news/news-1/research');
    expect(newsDetail.status).toBe(200);
    expect(newsDetail.body.data.article.id).toBe('news-1');
    expect(newsDetail.body.data.research.sectionsJson.whatActuallyHappened).toBeTruthy();

    const uploadRes = await request(app)
      .post('/api/chat/upload-document')
      .attach('document', Buffer.from('Ticker,Price\nEICHERMOT,4920\n', 'utf8'), {
        filename: 'watchlist.csv',
        contentType: 'text/csv',
      });
    expect(uploadRes.status).toBe(201);
    const attId = uploadRes.body.data.attachment.id;
    expect(uploadRes.body.data.attachment.extraction.extractedPreview).toContain('EICHERMOT');

    const delRes = await request(app).delete(`/api/chat/attachments/${attId}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const unauthAsk = await request(app).post('/api/news/news-1/ask').send({ question: 'Impact?' });
    expect(unauthAsk.status).toBe(401);
  });
});
