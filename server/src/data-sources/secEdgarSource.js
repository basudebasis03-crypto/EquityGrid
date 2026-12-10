import { env } from '../config/env.js';
import { cacheGet, cacheSet } from '../cache/cacheManager.js';
import { createExternalHttpClient } from '../utils/httpClient.js';

let lastSecCallMs = 0;

async function throttleSecRequest() {
  const elapsed = Date.now() - lastSecCallMs;
  if (elapsed < 130) {
    await new Promise((resolve) => setTimeout(resolve, 130 - elapsed));
  }
  lastSecCallMs = Date.now();
}

function padCik(cik) {
  return String(cik || '').replace(/\D/g, '').padStart(10, '0');
}

function getSecClient(baseURL = 'https://data.sec.gov') {
  return createExternalHttpClient({
    baseURL,
    timeoutMs: 12000,
    headers: {
      'User-Agent': env.SEC_USER_AGENT || 'EquityGridResearch/1.0 (contact@equitygrid.local)',
      Accept: 'application/json',
    },
  });
}

export async function lookupCikByTicker(ticker) {
  const clean = String(ticker || '').trim().toUpperCase();
  if (!clean) return null;

  const cacheKey = 'sec:company_tickers';
  let mapping = await cacheGet(cacheKey);
  if (!mapping) {
    await throttleSecRequest();
    const client = getSecClient('https://www.sec.gov');
    const { data } = await client.get('/files/company_tickers.json');
    mapping = {};
    for (const item of Object.values(data || {})) {
      if (item?.ticker) {
        mapping[String(item.ticker).toUpperCase()] = {
          cik: padCik(item.cik_str),
          title: item.title,
          ticker: String(item.ticker).toUpperCase(),
        };
      }
    }
    await cacheSet(cacheKey, mapping, 86400);
  }

  return mapping[clean] || null;
}

export async function fetchSecSubmissions(cikOrTicker, limit = 12) {
  let cik10 = /^\d+$/.test(String(cikOrTicker || '')) ? padCik(cikOrTicker) : null;
  if (!cik10) {
    const resolved = await lookupCikByTicker(cikOrTicker);
    if (!resolved) return { available: false, provider: 'SEC EDGAR', filings: [], reason: 'CIK not found in SEC registry' };
    cik10 = resolved.cik;
  }

  const cacheKey = `sec:submissions:${cik10}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  await throttleSecRequest();
  const client = getSecClient('https://data.sec.gov');
  const { data } = await client.get(`/submissions/CIK${cik10}.json`);

  const recent = data?.filings?.recent || {};
  const forms = recent.form || [];
  const dates = recent.filingDate || [];
  const reportDates = recent.reportDate || [];
  const accessions = recent.accessionNumber || [];
  const primaryDocs = recent.primaryDocument || [];
  const descriptions = recent.primaryDocDescription || [];

  const filings = [];
  const numericCik = String(Number(cik10));
  for (let i = 0; i < forms.length && filings.length < limit; i++) {
    const form = forms[i];
    if (!['10-K', '10-Q', '8-K', '20-F', '6-K'].includes(form)) continue;
    const accNoDash = String(accessions[i] || '').replace(/-/g, '');
    const doc = primaryDocs[i] || '';
    const documentUrl = accNoDash && doc
      ? `https://www.sec.gov/Archives/edgar/data/${numericCik}/${accNoDash}/${doc}`
      : `https://www.sec.gov/edgar/browse/?CIK=${cik10}`;

    filings.push({
      externalId: `sec-${cik10}-${accessions[i]}`,
      formType: form,
      title: `${data.name} Form ${form}${descriptions[i] ? ` — ${descriptions[i]}` : ''}`,
      accessionNumber: accessions[i],
      filingDate: dates[i],
      reportDate: reportDates[i] || dates[i],
      documentUrl,
      dataProvider: 'SEC EDGAR',
      attribution: 'Source: U.S. Securities and Exchange Commission (EDGAR API)',
    });
  }

  const result = {
    available: true,
    provider: 'SEC EDGAR',
    cik: cik10,
    entityName: data?.name || null,
    sicDescription: data?.sicDescription || null,
    exchanges: data?.exchanges || [],
    filings,
    fetchedAt: new Date().toISOString(),
  };

  await cacheSet(cacheKey, result, 1800);
  return result;
}

function extractLatestFactSeries(usGaap, tagCandidates, limit = 6) {
  for (const tag of tagCandidates) {
    const node = usGaap?.[tag];
    const usdItems = node?.units?.USD || node?.units?.['USD/shares'] || [];
    if (usdItems.length > 0) {
      const annualOrQtr = usdItems
        .filter((x) => ['10-K', '10-Q'].includes(x.form) && x.val !== undefined)
        .sort((a, b) => String(b.end).localeCompare(String(a.end)));

      const deduped = [];
      const seen = new Set();
      for (const item of annualOrQtr) {
        const key = `${item.fy}-${item.fp}-${item.form}`;
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push({
          tag,
          value: item.val,
          endDate: item.end,
          filedDate: item.filed,
          fiscalYear: item.fy,
          fiscalPeriod: item.fp,
          form: item.form,
          accessionNumber: item.accn,
        });
        if (deduped.length >= limit) break;
      }
      if (deduped.length > 0) return deduped;
    }
  }
  return [];
}

export async function fetchSecCompanyFacts(cikOrTicker) {
  let cik10 = /^\d+$/.test(String(cikOrTicker || '')) ? padCik(cikOrTicker) : null;
  if (!cik10) {
    const resolved = await lookupCikByTicker(cikOrTicker);
    if (!resolved) return { available: false, provider: 'SEC EDGAR XBRL', metrics: {} };
    cik10 = resolved.cik;
  }

  const cacheKey = `sec:facts:${cik10}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  await throttleSecRequest();
  const client = getSecClient('https://data.sec.gov');
  const { data } = await client.get(`/api/xbrl/companyfacts/CIK${cik10}.json`);
  const usGaap = data?.facts?.['us-gaap'] || {};

  const result = {
    available: true,
    provider: 'SEC EDGAR XBRL CompanyFacts',
    cik: cik10,
    entityName: data?.entityName || null,
    sourceUrl: `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik10}.json`,
    attribution: 'Source: SEC EDGAR XBRL Company Facts API',
    fetchedAt: new Date().toISOString(),
    metrics: {
      revenue: extractLatestFactSeries(usGaap, [
        'RevenueFromContractWithCustomerExcludingAssessedTax',
        'Revenues',
        'SalesRevenueNet',
      ]),
      operatingIncome: extractLatestFactSeries(usGaap, ['OperatingIncomeLoss']),
      netIncome: extractLatestFactSeries(usGaap, ['NetIncomeLoss']),
      operatingCashFlow: extractLatestFactSeries(usGaap, ['NetCashProvidedByUsedInOperatingActivities']),
      cashAndEquivalents: extractLatestFactSeries(usGaap, ['CashAndCashEquivalentsAtCarryingValue']),
      longTermDebt: extractLatestFactSeries(usGaap, ['LongTermDebtNoncurrent', 'LongTermDebt']),
      epsDiluted: extractLatestFactSeries(usGaap, ['EarningsPerShareDiluted']),
    },
  };

  await cacheSet(cacheKey, result, 3600);
  return result;
}
