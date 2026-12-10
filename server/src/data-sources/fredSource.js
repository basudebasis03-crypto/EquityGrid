import { env } from '../config/env.js';
import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

export const CORE_FRED_SERIES = [
  { seriesId: 'FEDFUNDS', title: 'Federal Funds Effective Rate', region: 'US', category: 'INTEREST_RATES', unit: '%', frequency: 'Monthly' },
  { seriesId: 'DGS10', title: '10-Year Treasury Constant Maturity Rate', region: 'US', category: 'BOND_YIELDS', unit: '%', frequency: 'Daily' },
  { seriesId: 'CPIAUCSL', title: 'Consumer Price Index for All Urban Consumers', region: 'US', category: 'INFLATION', unit: 'Index 1982-84=100', frequency: 'Monthly' },
  { seriesId: 'UNRATE', title: 'US Unemployment Rate', region: 'US', category: 'LABOR', unit: '%', frequency: 'Monthly' },
  { seriesId: 'INDIRLTLT01STM', title: 'India Long-Term Government Bond Yields (10-Year)', region: 'IN', category: 'BOND_YIELDS', unit: '%', frequency: 'Monthly' },
];

export async function fetchFredSeries(seriesId, limit = 12) {
  if (!env.FRED_API_KEY || env.FRED_API_KEY === 'MY_FRED_API_KEY') {
    return {
      available: false,
      provider: 'FRED',
      seriesId,
      reason: 'FRED_API_KEY is not configured. Add FRED_API_KEY in .env to load live St. Louis Fed macroeconomic series.',
      observations: [],
    };
  }

  const cacheKey = `fred:${seriesId}:${limit}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const client = createExternalHttpClient({
    baseURL: 'https://api.stlouisfed.org',
    timeoutMs: 9000,
  });

  const { data } = await client.get('/fred/series/observations', {
    params: {
      series_id: seriesId,
      api_key: env.FRED_API_KEY,
      file_type: 'json',
      sort_order: 'desc',
      limit,
    },
  });

  const observations = (data?.observations || [])
    .filter((obs) => obs.value !== '.')
    .map((obs) => ({
      date: obs.date,
      value: Number(obs.value),
    }));

  const meta = CORE_FRED_SERIES.find((s) => s.seriesId === seriesId);
  const result = {
    available: observations.length > 0,
    provider: 'FRED (Federal Reserve Bank of St. Louis)',
    seriesId,
    title: meta?.title || seriesId,
    region: meta?.region || 'US',
    category: meta?.category || 'MACRO',
    unit: meta?.unit || '',
    frequency: meta?.frequency || 'Unknown',
    latestValue: observations[0]?.value ?? null,
    previousValue: observations[1]?.value ?? null,
    latestDate: observations[0]?.date ?? null,
    observations,
    sourceUrl: `https://fred.stlouisfed.org/series/${seriesId}`,
    attribution: 'Source: Federal Reserve Bank of St. Louis (FRED)',
    fetchedAt: new Date().toISOString(),
  };

  await cacheSet(cacheKey, result, 3600);
  return result;
}

export async function fetchMacroOverview() {
  const results = await Promise.allSettled(
    CORE_FRED_SERIES.map((s) => fetchFredSeries(s.seriesId, 6))
  );

  return results.map((res, idx) => {
    const meta = CORE_FRED_SERIES[idx];
    if (res.status === 'fulfilled') return res.value;
    return {
      available: false,
      provider: 'FRED',
      ...meta,
      reason: res.reason?.message || 'Unable to reach FRED API',
      observations: [],
    };
  });
}
