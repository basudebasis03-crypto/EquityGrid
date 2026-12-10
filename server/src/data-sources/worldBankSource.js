import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

const WORLD_BANK_SERIES = [
  { code: 'NY.GDP.MKTP.KD.ZG', label: 'GDP Growth (Annual %)', unit: '%' },
  { code: 'FP.CPI.TOTL.ZG', label: 'Consumer Price Inflation (Annual %)', unit: '%' },
];

/**
 * Queries official World Bank Open Data API v2 for India & United States macro indicators.
 * Open dataset without API key requirement; always attributed to World Bank Open Data.
 */
export async function fetchWorldBankMacro(countries = ['IND', 'USA']) {
  const countryKey = countries.join(';');
  const cacheKey = `worldbank:${countryKey}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const client = createExternalHttpClient({
    baseURL: 'https://api.worldbank.org',
    timeoutMs: 6500,
  });

  const indicators = [];
  for (const series of WORLD_BANK_SERIES) {
    try {
      const { data } = await client.get(
        `/v2/country/${encodeURIComponent(countryKey)}/indicator/${series.code}`,
        { params: { format: 'json', per_page: 8 } }
      );
      const rows = Array.isArray(data?.[1]) ? data[1] : [];
      for (const countryIso of countries) {
        const latest = rows.find(
          (r) => r.countryiso3code === countryIso && r.value !== null && r.value !== undefined
        );
        if (latest) {
          indicators.push({
            provider: 'World Bank Open Data',
            seriesId: `${countryIso}:${series.code}`,
            country: latest.country?.value || countryIso,
            countryCode: countryIso,
            title: `${latest.country?.value || countryIso} — ${series.label}`,
            latestValue: Number(Number(latest.value).toFixed(2)),
            unit: series.unit,
            latestDate: String(latest.date),
            sourceUrl: `https://data.worldbank.org/indicator/${series.code}?locations=${countryIso === 'IND' ? 'IN' : 'US'}`,
            attribution: 'Source: World Bank Open Data API v2',
            available: true,
          });
        }
      }
    } catch {
      // non-blocking open macro feed
    }
  }

  const out = {
    available: indicators.length > 0,
    provider: 'World Bank Open Data',
    indicators,
    fetchedAt: new Date().toISOString(),
  };
  await cacheSet(cacheKey, out, 21600);
  return out;
}
