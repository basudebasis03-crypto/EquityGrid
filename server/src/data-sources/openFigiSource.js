import { env } from '../config/env.js';
import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

export async function lookupOpenFigi(ticker, exchCode = null) {
  const clean = String(ticker || '').trim().toUpperCase();
  if (!clean) return { available: false, instruments: [] };

  const cacheKey = `openfigi:${clean}:${exchCode || 'ALL'}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const headers = { 'Content-Type': 'application/json' };
  if (env.OPENFIGI_API_KEY) {
    headers['X-OPENFIGI-APIKEY'] = env.OPENFIGI_API_KEY;
  }

  const client = createExternalHttpClient({
    baseURL: 'https://api.openfigi.com',
    timeoutMs: 8000,
    headers,
  });

  const job = { idType: 'TICKER', idValue: clean };
  if (exchCode) job.exchCode = exchCode;

  const { data } = await client.post('/v3/mapping', [job]);
  const first = Array.isArray(data) ? data[0] : null;
  const instruments = (first?.data || []).slice(0, 8).map((item) => ({
    figi: item.figi,
    compositeFigi: item.compositeFIGI,
    shareClassFigi: item.shareClassFIGI,
    name: item.name,
    ticker: item.ticker,
    exchCode: item.exchCode,
    securityType: item.securityType,
    marketSector: item.marketSector,
  }));

  const result = {
    available: instruments.length > 0,
    provider: 'OpenFIGI',
    sourceUrl: 'https://www.openfigi.com/api/documentation',
    attribution: 'Instrument identifiers provided via OpenFIGI (Bloomberg)',
    instruments,
    fetchedAt: new Date().toISOString(),
  };

  await cacheSet(cacheKey, result, 86400);
  return result;
}
