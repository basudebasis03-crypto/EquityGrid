import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

const OFFICIAL_RSS_FEEDS = [
  {
    id: 'fed-press',
    name: 'Federal Reserve Press Releases',
    url: 'https://www.federalreserve.gov/feeds/press_all.xml',
    market: 'US',
    category: 'Government Policies',
    verificationStatus: 'VERIFIED_FILING',
    verificationLabel: 'Officially Confirmed',
  },
  {
    id: 'sec-press',
    name: 'US SEC Press Releases',
    url: 'https://www.sec.gov/news/pressreleases.rss',
    market: 'US',
    category: 'Global Stock Market',
    verificationStatus: 'VERIFIED_FILING',
    verificationLabel: 'Officially Confirmed',
  },
  {
    id: 'rbi-press',
    name: 'Reserve Bank of India Press Releases',
    url: 'https://www.rbi.org.in/pressreleases_rss.xml',
    market: 'IN',
    category: 'Banking & Finance',
    verificationStatus: 'VERIFIED_FILING',
    verificationLabel: 'Officially Confirmed',
  },
  {
    id: 'ecb-press',
    name: 'European Central Bank Press Releases',
    url: 'https://www.ecb.europa.eu/rss/press.html',
    market: 'EU',
    category: 'International Economy',
    verificationStatus: 'VERIFIED_FILING',
    verificationLabel: 'Officially Confirmed',
  },
];

function decodeXmlEntities(str = '') {
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml = '', limit = 5) {
  const items = [];
  const itemMatches = String(xml).match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of itemMatches.slice(0, limit)) {
    const title = decodeXmlEntities((block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = decodeXmlEntities((block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const pubDate = decodeXmlEntities(
      (block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || ''
    );
    const description = decodeXmlEntities(
      (block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || ''
    );
    if (!title || !link) continue;
    let isoDate = new Date().toISOString();
    if (pubDate) {
      const d = new Date(pubDate);
      if (!Number.isNaN(d.getTime())) isoDate = d.toISOString();
    }
    items.push({ title, link, publishedAt: isoDate, description: description.slice(0, 240) });
  }
  return items;
}

/**
 * Fetches official central-bank and regulatory public RSS releases with caching and strict attribution.
 */
export async function fetchOfficialInstitutionalNews(maxPerFeed = 3) {
  const cacheKey = `rss:official:${maxPerFeed}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const client = createExternalHttpClient({
    timeoutMs: 4200,
    headers: { 'User-Agent': 'EquityGridResearch/1.0 (contact@equitygrid.local)' },
  });

  const results = await Promise.allSettled(
    OFFICIAL_RSS_FEEDS.map(async (feed) => {
      const { data } = await client.get(feed.url, { responseType: 'text' });
      const parsed = parseRssItems(data, maxPerFeed);
      return parsed.map((item, idx) => ({
        id: `rss-${feed.id}-${idx}-${Buffer.from(item.link).toString('base64url').slice(0, 8)}`,
        ticker: feed.market === 'IN' ? 'RBI' : feed.market === 'EU' ? 'ECB' : 'MACRO',
        sector: 'Policy & Regulation',
        market: feed.market,
        category: feed.category,
        headline: item.title,
        summary: item.description || `Official release published by ${feed.name}.`,
        aiSummary: null,
        isAiSummary: false,
        source: feed.name,
        originalUrl: item.link,
        timestamp: item.publishedAt.slice(0, 10),
        publishedAt: item.publishedAt,
        status: 'VERIFIED FILING',
        verificationStatus: feed.verificationStatus,
        verificationLabel: feed.verificationLabel,
        dataProvider: feed.name,
      }));
    })
  );

  const articles = [];
  for (const res of results) {
    if (res.status === 'fulfilled') articles.push(...res.value);
  }

  await cacheSet(cacheKey, articles, 900);
  return articles;
}
