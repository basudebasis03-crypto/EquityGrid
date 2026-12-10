import crypto from 'crypto';
import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

export function computeNewsContentHash(headline, sourceDomain = '') {
  const normalized = String(headline || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto
    .createHash('sha256')
    .update(`${normalized}|${String(sourceDomain).toLowerCase()}`)
    .digest('hex');
}

export function detectDuplicates(articles = []) {
  const seenHashes = new Set();
  const seenNormalizedTitles = [];
  const results = [];

  for (const item of articles) {
    const cleanTitle = String(item.headline || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const tokens = new Set(cleanTitle.split(' ').filter((w) => w.length > 3));

    const hash = computeNewsContentHash(item.headline, item.source);
    let duplicateOf = null;
    if (seenHashes.has(hash)) {
      duplicateOf = hash;
    } else {
      for (const prev of seenNormalizedTitles) {
        let overlap = 0;
        for (const t of tokens) {
          if (prev.tokens.has(t)) overlap++;
        }
        const unionSize = new Set([...tokens, ...prev.tokens]).size;
        if (unionSize > 0 && overlap / unionSize >= 0.72) {
          duplicateOf = prev.id;
          break;
        }
      }
    }

    seenHashes.add(hash);
    seenNormalizedTitles.push({ id: item.id || hash, tokens });
    results.push({ ...item, contentHash: hash, duplicateOfId: duplicateOf });
  }

  return results;
}

/**
 * Queries GDELT 2.0 Doc API (open public news discovery index) for company/market headlines.
 * Never republishes full copyrighted articles; returns title, source domain, timestamp, and URL only.
 */
export async function fetchGdeltNews(query, maxRecords = 12) {
  const cleanQuery = String(query || 'stock market earnings').trim();
  const cacheKey = `gdelt:${cleanQuery.toLowerCase()}:${maxRecords}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const client = createExternalHttpClient({
    baseURL: 'https://api.gdeltproject.org',
    timeoutMs: 9000,
  });

  const { data } = await client.get('/api/v2/doc/doc', {
    params: {
      query: `${cleanQuery} sourcelang:eng`,
      mode: 'ArtList',
      maxrecords: maxRecords,
      format: 'json',
      sort: 'DateDesc',
    },
  });

  const rawArticles = Array.isArray(data?.articles) ? data.articles : [];
  const mapped = rawArticles.map((art, idx) => ({
    id: `gdelt-${computeNewsContentHash(art.title, art.domain).slice(0, 12)}-${idx}`,
    headline: art.title || 'Untitled Financial Headline',
    summary: `Published by ${art.domain || 'external publisher'}. Review the primary publisher article or official exchange filings for verification.`,
    source: art.domain || 'GDELT Open Index',
    originalUrl: art.url,
    publishedAt: art.seendate
      ? new Date(
          `${art.seendate.slice(0, 4)}-${art.seendate.slice(4, 6)}-${art.seendate.slice(6, 8)}T${art.seendate.slice(9, 11)}:${art.seendate.slice(11, 13)}:${art.seendate.slice(13, 15)}Z`
        ).toISOString()
      : new Date().toISOString(),
    verificationStatus: 'CORROBORATED_NEWS',
    dataProvider: 'GDELT Project Doc API v2',
    isAiSummary: false,
  }));

  const deduped = detectDuplicates(mapped);
  const result = {
    available: true,
    provider: 'GDELT Project Doc API v2',
    attribution: 'News discovery metadata via GDELT Project (https://www.gdeltproject.org/)',
    articles: deduped,
    fetchedAt: new Date().toISOString(),
  };

  await cacheSet(cacheKey, result, 600);
  return result;
}
