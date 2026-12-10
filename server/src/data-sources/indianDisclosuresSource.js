import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

const INDIA_COMPANY_IR_LINKS = {
  RELIANCE: {
    symbol: 'RELIANCE',
    exchange: 'NSE',
    nseUrl: 'https://www.nseindia.com/get-quotes/equity?symbol=RELIANCE',
    bseUrl: 'https://www.bseindia.com/stock-share-price/reliance-industries-ltd/reliance/500325/',
    irUrl: 'https://www.ril.com/investors/financial-reporting',
  },
  TCS: {
    symbol: 'TCS',
    exchange: 'NSE',
    nseUrl: 'https://www.nseindia.com/get-quotes/equity?symbol=TCS',
    bseUrl: 'https://www.bseindia.com/stock-share-price/tata-consultancy-services-ltd/tcs/532540/',
    irUrl: 'https://www.tcs.com/investor-relations',
  },
  HDFCBANK: {
    symbol: 'HDFCBANK',
    exchange: 'NSE',
    nseUrl: 'https://www.nseindia.com/get-quotes/equity?symbol=HDFCBANK',
    bseUrl: 'https://www.bseindia.com/stock-share-price/hdfc-bank-ltd/hdfcbank/500180/',
    irUrl: 'https://www.hdfcbank.com/personal/about-us/investor-relations',
  },
};

/**
 * Compliant adapter for Indian NSE/BSE public corporate announcements & investor-relations portals.
 * Respects exchange terms: does not bypass anti-bot controls or scrape restricted real-time feeds.
 */
export async function fetchIndianDisclosures(symbol) {
  const clean = String(symbol || '').trim().toUpperCase();
  const links = INDIA_COMPANY_IR_LINKS[clean] || {
    symbol: clean,
    exchange: 'NSE',
    nseUrl: `https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(clean)}`,
    bseUrl: 'https://www.bseindia.com/corporates/ann.html',
    irUrl: null,
  };

  const cacheKey = `in:disclosures:${clean}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  // Attempt compliant public BSE announcement JSON lookup (no anti-bot bypass)
  try {
    const client = createExternalHttpClient({
      baseURL: 'https://api.bseindia.com',
      timeoutMs: 6000,
      headers: {
        'User-Agent': 'EquityGridResearch/1.0',
        Referer: 'https://www.bseindia.com/',
      },
    });
    const { data } = await client.get('/BseIndiaAPI/api/AnnSubCategoryGetData/w', {
      params: {
        pageno: 1,
        strCat: '-1',
        strPrevDate: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10).replace(/-/g, ''),
        strToDate: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
        strSearch: 'P',
        strType: 'C',
      },
    });

    const rows = Array.isArray(data?.Table) ? data.Table : [];
    const matched = rows
      .filter((r) => String(r.SLONGNAME || r.NEWS_SUBJECT || '').toUpperCase().includes(clean))
      .slice(0, 6)
      .map((r) => ({
        title: r.HEADLINE || r.NEWSSUB || 'BSE Corporate Announcement',
        date: r.NEWS_DT || r.DT_TM || new Date().toISOString().slice(0, 10),
        category: r.CATEGORYNAME || 'Exchange Circular',
        documentUrl: r.ATTACHMENTNAME
          ? `https://www.bseindia.com/xml-data/corpfiling/AttachLive/${r.ATTACHMENTNAME}`
          : links.bseUrl,
        dataProvider: 'BSE India Public Disclosures',
      }));

    const out = {
      available: matched.length > 0,
      provider: 'NSE / BSE Official Disclosures',
      symbol: clean,
      officialLinks: links,
      disclosures: matched,
      complianceNotice:
        'Commercial redistribution of Indian exchange real-time market feeds requires direct NSE/BSE data licensing.',
      fetchedAt: new Date().toISOString(),
    };

    await cacheSet(cacheKey, out, 900);
    return out;
  } catch (err) {
    return {
      available: false,
      provider: 'NSE / BSE Official Disclosures',
      symbol: clean,
      officialLinks: links,
      disclosures: [],
      reason: `Live exchange announcement feed unreachable (${err.message}). Official portal links provided for manual verification.`,
      complianceNotice:
        'Commercial redistribution of Indian exchange real-time market feeds requires direct NSE/BSE data licensing.',
      fetchedAt: new Date().toISOString(),
    };
  }
}
