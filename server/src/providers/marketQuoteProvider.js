import { env } from '../config/env.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

/**
 * Licensed Market Data Provider Adapter.
 * Supports Alpha Vantage or Twelve Data when licensed keys are provided.
 * Strictly preserves source attribution, currency, exchange, and freshness status (DELAYED / END_OF_DAY).
 */
export class MarketQuoteProvider {
  constructor() {
    this.provider = (env.MARKET_DATA_PROVIDER || 'none').toLowerCase();
    this.apiKey = env.MARKET_DATA_API_KEY || '';
  }

  isConfigured() {
    return this.provider !== 'none' && Boolean(this.apiKey);
  }

  getMetadata() {
    return {
      provider: this.provider,
      configured: this.isConfigured(),
      licensingNotice:
        this.provider === 'none'
          ? 'No licensed real-time quote vendor configured. Set MARKET_DATA_PROVIDER and MARKET_DATA_API_KEY for live exchange quotes.'
          : `Configured with ${this.provider}. Adhere to provider licensing terms before commercial redistribution.`,
    };
  }

  async fetchQuote(symbol, exchange = 'NASDAQ') {
    if (!this.isConfigured()) {
      return null;
    }

    if (this.provider === 'alphavantage') {
      const client = createExternalHttpClient({ baseURL: 'https://www.alphavantage.co', timeoutMs: 8000 });
      const { data } = await client.get('/query', {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol,
          apikey: this.apiKey,
        },
      });
      const q = data?.['Global Quote'];
      if (!q || !q['05. price']) return null;
      return {
        symbol,
        exchange,
        price: Number(q['05. price']),
        open: Number(q['02. open']),
        high: Number(q['03. high']),
        low: Number(q['04. low']),
        volume: Number(q['06. volume']),
        change: Number(q['09. change']),
        changePct: Number(String(q['10. change percent'] || '0').replace('%', '')),
        currency: exchange === 'NSE' || exchange === 'BSE' ? 'INR' : 'USD',
        dataProvider: 'Alpha Vantage',
        sourceUrl: 'https://www.alphavantage.co/documentation/',
        freshnessStatus: 'DELAYED',
        marketTimestamp: q['07. latest trading day']
          ? new Date(q['07. latest trading day']).toISOString()
          : new Date().toISOString(),
      };
    }

    if (this.provider === 'twelvedata') {
      const client = createExternalHttpClient({ baseURL: 'https://api.twelvedata.com', timeoutMs: 8000 });
      const { data } = await client.get('/quote', {
        params: {
          symbol,
          exchange,
          apikey: this.apiKey,
        },
      });
      if (!data || data.code || !data.close) return null;
      return {
        symbol,
        exchange: data.exchange || exchange,
        price: Number(data.close),
        open: Number(data.open),
        high: Number(data.high),
        low: Number(data.low),
        volume: Number(data.volume || 0),
        change: Number(data.change || 0),
        changePct: Number(data.percent_change || 0),
        currency: data.currency || 'USD',
        dataProvider: 'Twelve Data',
        sourceUrl: 'https://twelvedata.com/docs',
        freshnessStatus: data.is_market_open ? 'DELAYED' : 'END_OF_DAY',
        marketTimestamp: data.datetime ? new Date(data.datetime).toISOString() : new Date().toISOString(),
      };
    }

    return null;
  }
}

export const marketQuoteProvider = new MarketQuoteProvider();
