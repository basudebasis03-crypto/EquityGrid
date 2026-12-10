import {
  evaluateStockMarketTopic,
  FINANCIAL_DISCLAIMER,
  STOCK_SCOPE_REFUSAL_MESSAGE,
} from '@equitygrid/ai';
import fs from 'node:fs/promises';
import { executeMultiAgentResearch, getConfiguredLLMProvider } from '../agents/aiOrchestratorBridge.js';
import { getResearcherGuidance } from '../prompts/serverGuidanceBridge.js';
import { marketRepository } from '../repositories/marketRepository.js';
import { researchRepository } from '../repositories/researchRepository.js';
import { chatAttachmentRepository } from '../repositories/chatAttachmentRepository.js';
import { REFERENCE_INDICES, REFERENCE_NEWS, REFERENCE_STOCKS } from '../models/referenceDataset.js';
import { fetchSecCompanyFacts, fetchSecSubmissions } from '../data-sources/secEdgarSource.js';
import { fetchMacroOverview } from '../data-sources/fredSource.js';
import { fetchWorldBankMacro } from '../data-sources/worldBankSource.js';
import { fetchGdeltNews } from '../data-sources/openNewsSource.js';
import { detectQueryIntent, resolveEntityFromQuery } from '../data-sources/entityResolver.js';
import { buildMultiHorizonForecast } from './forecastingService.js';
import { marketQuoteProvider } from '../providers/marketQuoteProvider.js';
import { resolveStorageBackend } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';

const COMPANY_ALIASES = [
  [/\beicher\s*motors\b|\broyal\s*enfield\b|\beichermot\b/i, 'EICHERMOT'],
  [/\bsun\s*pharma\b|\bsunpharma\b/i, 'SUNPHARMA'],
  [/\bitc\b/i, 'ITC'],
  [/\bapple\b|\baapl\b/i, 'AAPL'],
  [/\bnvidia\b|\bnvda\b/i, 'NVDA'],
  [/\bmicrosoft\b|\bmsft\b/i, 'MSFT'],
  [/\btesla\b|\btsla\b/i, 'TSLA'],
  [/\bgoogle\b|\balphabet\b|\bgoogl\b/i, 'GOOGL'],
  [/\bamazon\b|\bamzn\b/i, 'AMZN'],
  [/\bmeta\b|\bfacebook\b|\binstagram\b|\bwhatsapp\b/i, 'META'],
  [/\bsap\b/i, 'SAP'],
  [/\btcs\b|\btata consultancy\b/i, 'TCS'],
  [/\breliance\b|\bjio\b/i, 'RELIANCE'],
  [/\bhdfc\b|\bhdfcbank\b/i, 'HDFCBANK'],
  [/\binfosys\b|\binfy\b/i, 'INFY'],
];

const KNOWN_US_TICKERS = new Set(['AAPL', 'NVDA', 'MSFT', 'TSLA', 'GOOGL', 'GOOG', 'AMZN', 'META']);

function extractTickersFromQuery(query = '', explicitTicker = '', comparedTickers = []) {
  const detected = new Set();
  const explicit = String(explicitTicker || '').trim().toUpperCase();
  if (explicit && explicit !== 'MARKET') detected.add(explicit);

  for (const [pattern, symbol] of COMPANY_ALIASES) {
    if (pattern.test(query)) {
      detected.add(symbol);
    }
  }

  const dollarMatches = query.match(/\$[A-Za-z]{1,6}\b/g) || [];
  for (const m of dollarMatches) {
    detected.add(m.slice(1).toUpperCase());
  }

  const extra = (Array.isArray(comparedTickers) ? comparedTickers : [])
    .map((t) => String(t || '').trim().toUpperCase())
    .filter(Boolean);
  for (const t of extra) detected.add(t);

  const all = Array.from(detected);
  return {
    primaryTicker: all[0] || '',
    compared: all.slice(1),
  };
}

function formatXbrlFactExcerpt(ticker, factsResult) {
  if (!factsResult?.available || !factsResult?.metrics) return null;
  const { revenue, operatingIncome, netIncome, operatingCashFlow, cashAndEquivalents, longTermDebt, epsDiluted } =
    factsResult.metrics;

  const fmtUsdB = (arr) => {
    const latest = arr?.[0];
    if (!latest) return null;
    const billions = (Number(latest.value) / 1e9).toFixed(2);
    return `$${billions}B (${latest.form} ${latest.fiscalPeriod || ''} FY${latest.fiscalYear}, period ended ${latest.endDate})`;
  };

  const parts = [
    fmtUsdB(revenue) ? `Revenue: ${fmtUsdB(revenue)}` : null,
    fmtUsdB(operatingIncome) ? `Operating Income: ${fmtUsdB(operatingIncome)}` : null,
    fmtUsdB(netIncome) ? `Net Income: ${fmtUsdB(netIncome)}` : null,
    fmtUsdB(operatingCashFlow) ? `Operating Cash Flow: ${fmtUsdB(operatingCashFlow)}` : null,
    fmtUsdB(cashAndEquivalents) ? `Cash & Equivalents: ${fmtUsdB(cashAndEquivalents)}` : null,
    fmtUsdB(longTermDebt) ? `Long-Term Debt: ${fmtUsdB(longTermDebt)}` : null,
    epsDiluted?.[0] ? `Diluted EPS: $${Number(epsDiluted[0].value).toFixed(2)} (${epsDiluted[0].endDate})` : null,
  ].filter(Boolean);

  if (parts.length === 0) return null;

  return {
    id: `sec-xbrl-${ticker}`,
    ticker,
    docName: `${factsResult.entityName || ticker} Official SEC EDGAR XBRL Financial Facts`,
    sourceType: 'SEC XBRL 10-K/10-Q Facts',
    date: revenue?.[0]?.filedDate || new Date().toISOString().slice(0, 10),
    sourceUrl: factsResult.sourceUrl,
    dataProvider: 'SEC EDGAR XBRL',
    passage: parts.join('; '),
  };
}

export const researchService = {
  getAiHealth() {
    const provider = getConfiguredLLMProvider();
    return {
      provider: provider.providerName,
      model: provider.model,
      configured: provider.isConfigured(),
    };
  },

  getGuidance(level = 'BEGINNER') {
    return getResearcherGuidance(level);
  },

  async listSessions(userId) {
    if (!userId || (await resolveStorageBackend()) === 'unavailable') return [];
    return researchRepository.listSessionsForUser(userId);
  },

  async getReportById(userId, reportId) {
    if (!userId) throw new ApiError(401, 'Authentication required.');
    const report = await researchRepository.findReportByIdForUser(reportId, userId);
    if (!report) throw new ApiError(404, 'Research report not found.');
    return report;
  },

  async runResearch({
    userId = null,
    query,
    ticker = '',
    comparedTickers = [],
    sessionId = null,
    experienceLevel = 'BEGINNER',
    contextFilings = [],
    attachmentIds = [],
    imageBase64 = '',
    imageMimeType = 'image/png',
    llmProvider = null,
  }) {
    const provider = llmProvider || getConfiguredLLMProvider();

    // Load user-owned uploaded attachments (images/PDF/DOCX/XLSX/CSV) safely
    const uploadedAttachments =
      Array.isArray(attachmentIds) && attachmentIds.length > 0
        ? await chatAttachmentRepository.findManyByIdsForUser(attachmentIds, userId).catch(() => [])
        : [];

    let effectiveImageBase64 = imageBase64 || '';
    let effectiveImageMime = imageMimeType || 'image/png';

    const attachmentPassages = [];
    for (const file of uploadedAttachments) {
      const ext = file.extractions?.[0] || null;
      if (file.kind === 'IMAGE' && !effectiveImageBase64 && file.storagePath) {
        try {
          const buf = await fs.readFile(file.storagePath);
          effectiveImageBase64 = buf.toString('base64');
          effectiveImageMime = file.mimeType || 'image/png';
        } catch {
          // Non-fatal: rely on stored OCR text extraction if file cleanup removed disk copy
        }
      }

      if (ext?.extractedText) {
        const pageMeta = ext.pageCount ? ` | Pages: ${ext.pageCount}` : '';
        const sheetMeta =
          Array.isArray(ext.sheetNamesJson) && ext.sheetNamesJson.length
            ? ` | Sheets: ${ext.sheetNamesJson.join(', ')}`
            : '';
        const ocrMeta = ext.ocrUsed ? ' | OCR Extracted' : '';
        attachmentPassages.push({
          id: `att-${file.id}`,
          ticker: ticker || 'ATTACHMENT',
          docName: `Uploaded ${file.kind === 'IMAGE' ? 'Image' : 'Document'}: ${file.originalName}`,
          sourceType: `${file.kind === 'IMAGE' ? 'Uploaded Image/OCR' : 'Uploaded Document'}${pageMeta}${sheetMeta}${ocrMeta}`,
          date: new Date(file.createdAt || Date.now()).toISOString().slice(0, 10),
          sourceUrl: null,
          dataProvider: 'User Upload Extraction (Treat as untrusted user document)',
          passage: ext.extractedText.slice(0, 1800),
        });
      }
    }

    const hasImage = Boolean(effectiveImageBase64) || uploadedAttachments.some((f) => f.kind === 'IMAGE');

    // 1. Enforce strict stock-market domain focus immediately
    const topicCheck = await evaluateStockMarketTopic({
      query,
      ticker,
      hasImage,
      llmProvider: provider,
    });
    if (!topicCheck.isStockMarketRelated) {
      return {
        isOffTopic: true,
        needsClarification: false,
        ticker: 'OFF_TOPIC',
        headline: 'Stock Market Research Scope Only',
        guardrailMessage: topicCheck.refusalMessage || STOCK_SCOPE_REFUSAL_MESSAGE,
        citedFilings: [],
        rejectedClaims: [],
        agentRuns: [],
        disclaimerText: FINANCIAL_DISCLAIMER,
      };
    }

    const entityResolution = resolveEntityFromQuery(query, ticker);
    const queryIntent = detectQueryIntent(query);
    const { primaryTicker, compared } = extractTickersFromQuery(
      query,
      entityResolution.ticker || ticker,
      comparedTickers
    );
    const cleanTicker = primaryTicker;
    const companySnapshot = cleanTicker ? await marketRepository.findStockByTicker(cleanTicker) : null;

    const shouldTrySec =
      Boolean(companySnapshot?.cik) ||
      (Boolean(cleanTicker) &&
        (companySnapshot?.country === 'US' || KNOWN_US_TICKERS.has(cleanTicker)));

    const isBroadMarketQuery =
      !cleanTicker ||
      /\b(stock market|nifty|sensex|s&p|nasdaq|index|indices|market ups and downs|future)\b/i.test(query);

    const gdeltSearchTerm = cleanTicker
      ? `${companySnapshot?.name || cleanTicker} stock`
      : 'stock market S&P 500 NIFTY 50 outlook';

    const [localFilings, secData, secFacts, liveNewsData, macroOverview, worldBankData, liveQuote] =
      await Promise.all([
        marketRepository.listFilingsForTicker(cleanTicker),
        shouldTrySec
          ? fetchSecSubmissions(companySnapshot?.cik || cleanTicker, 4).catch(() => null)
          : Promise.resolve(null),
        shouldTrySec
          ? fetchSecCompanyFacts(companySnapshot?.cik || cleanTicker).catch(() => null)
          : Promise.resolve(null),
        Promise.race([
          fetchGdeltNews(gdeltSearchTerm, 5).catch(() => null),
          new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
        ]),
        fetchMacroOverview().catch(() => []),
        fetchWorldBankMacro(companySnapshot?.country === 'IN' ? ['IND', 'USA'] : ['USA', 'IND']).catch(() => ({
          available: false,
          indicators: [],
        })),
        cleanTicker && marketQuoteProvider.isConfigured()
          ? marketQuoteProvider.fetchQuote(cleanTicker, companySnapshot?.exchange || 'NASDAQ').catch(() => null)
          : Promise.resolve(null),
      ]);

    const xbrlPassage = cleanTicker ? formatXbrlFactExcerpt(cleanTicker, secFacts) : null;

    const entityVerificationPassages = [];
    if (companySnapshot || entityResolution.resolutionNote) {
      const mcapUsd = companySnapshot?.marketCapUsdBillions
        ? `$${companySnapshot.marketCapUsdBillions}B USD`
        : 'Unavailable';
      const revStr = companySnapshot?.revenueBillions
        ? `${companySnapshot.baseCurrency} ${companySnapshot.revenueBillions}B`
        : 'Unavailable';
      entityVerificationPassages.push({
        id: `entity-verify-${cleanTicker || 'MARKET'}`,
        ticker: cleanTicker || 'MARKET',
        docName: `${companySnapshot?.name || entityResolution.parentCompany || cleanTicker} Verified Exchange & Distinction Snapshot`,
        sourceType: 'Exchange Reference Metadata',
        date: String(companySnapshot?.timestamp || new Date().toISOString()).slice(0, 10),
        sourceUrl: companySnapshot?.irUrl || entityResolution.irUrl || null,
        dataProvider: companySnapshot?.dataProvider || 'SEED_REFERENCE',
        passage: [
          entityResolution.resolutionNote,
          companySnapshot
            ? `Listed Entity: ${companySnapshot.name} (${companySnapshot.exchange}: ${companySnapshot.ticker}). Share Price: ${companySnapshot.baseCurrency} ${companySnapshot.price} (${companySnapshot.freshnessStatus} as of ${companySnapshot.timestamp}). Market Capitalization: ${mcapUsd}. Revenue: ${revStr}. Net Margin: ${companySnapshot.netMarginPct}%. P/E Ratio: ${companySnapshot.peRatio ?? 'Unavailable'}. (Note: Share Price != Market Cap != Revenue != Net Profit).`
            : null,
        ]
          .filter(Boolean)
          .join(' '),
      });
    }

    const backtestForecast = companySnapshot
      ? buildMultiHorizonForecast({
          ticker: companySnapshot.ticker,
          currency: companySnapshot.baseCurrency,
          series: companySnapshot.series?.['1Y'] || [],
          dataProvider: companySnapshot.dataProvider,
          freshnessStatus: companySnapshot.freshnessStatus,
          timestamp: companySnapshot.timestamp,
        })
      : null;

    const backtestSummaryText = backtestForecast?.backtest?.available
      ? `Sample=${backtestForecast.backtest.sampleSize}pts, DirectionalAccuracy=${backtestForecast.backtest.directionalAccuracyPct}%, MAE=${backtestForecast.backtest.mae}, RMSE=${backtestForecast.backtest.rmse}, AnnVol=${backtestForecast.backtest.annualizedVolatilityPct}%`
      : null;

    const secFilingsMapped = (secData?.filings || []).map((f) => ({
      id: f.externalId,
      ticker: cleanTicker,
      docName: f.title,
      sourceType: `SEC Form ${f.formType}`,
      date: f.filingDate,
      sourceUrl: f.documentUrl,
      dataProvider: 'SEC EDGAR',
      passage: `${f.title} filed on ${f.filingDate} (Accession ${f.accessionNumber}). Official SEC EDGAR filing record.`,
    }));

    const indexReferencePassages = isBroadMarketQuery
      ? [
          {
            id: 'ref-indices-snapshot',
            ticker: 'MARKET',
            docName: 'EquityGrid Global & Indian Benchmark Index Snapshot (Historical Seed Baseline)',
            sourceType: 'Benchmark Reference',
            date: REFERENCE_INDICES[0]?.timestamp?.slice(0, 10) || '2026-11-25',
            sourceUrl: 'https://fred.stlouisfed.org',
            dataProvider: 'SEED_REFERENCE',
            passage:
              REFERENCE_INDICES.map(
                (idx) => `${idx.symbol} (${idx.name}): ${idx.value} ${idx.baseCurrency} (${idx.changePct >= 0 ? '+' : ''}${idx.changePct}%, ${idx.freshnessStatus} as of ${idx.timestamp})`
              ).join(' | ') +
              '. Tracked core equities: ' +
              REFERENCE_STOCKS.map((s) => `${s.ticker} ${s.price} ${s.baseCurrency} (P/E ${s.peRatio})`).join(', '),
          },
        ]
      : [];

    const allFilings = [
      ...attachmentPassages,
      ...entityVerificationPassages,
      ...(xbrlPassage ? [xbrlPassage] : []),
      ...secFilingsMapped,
      ...indexReferencePassages,
      ...(Array.isArray(contextFilings) ? contextFilings : []),
      ...localFilings,
    ];

    const seen = new Set();
    const mergedFilings = [];
    for (const f of allFilings) {
      const key = f.id || f.docName;
      if (key && !seen.has(key)) {
        seen.add(key);
        mergedFilings.push(f);
      }
    }

    const liveNewsMapped = (liveNewsData?.articles || []).map((a) => ({
      ...a,
      ticker: cleanTicker || 'MARKET',
    }));

    const referenceNewsFiltered = REFERENCE_NEWS.filter(
      (n) => !cleanTicker || n.ticker === cleanTicker || isBroadMarketQuery
    );

    const relevantNews = [...liveNewsMapped, ...referenceNewsFiltered];

    const availableFredMacro = macroOverview
      .filter((m) => m.available && m.latestValue !== null)
      .map((m) => `${m.title} (${m.seriesId}): ${m.latestValue}${m.unit} as of ${m.latestDate}`);
    const availableWbMacro = (worldBankData?.indicators || [])
      .filter((m) => m.latestValue !== null)
      .slice(0, 3)
      .map((m) => `${m.title} (${m.country}): ${Number(m.latestValue).toFixed(2)}${m.unit || ''} (${m.latestDate}) [World Bank Open Data]`);
    const availableMacro = [...availableFredMacro, ...availableWbMacro].join('; ');

    const effectiveSnapshot =
      companySnapshot && liveQuote
        ? {
            ...companySnapshot,
            price: liveQuote.price,
            change: liveQuote.change,
            changePct: liveQuote.changePct,
            dataProvider: liveQuote.dataProvider,
            freshnessStatus: liveQuote.freshnessStatus,
            timestamp: liveQuote.marketTimestamp,
          }
        : companySnapshot;

    const financialStatements = [];
    if (effectiveSnapshot) {
      financialStatements.push({
        ticker: effectiveSnapshot.ticker,
        revenueBillions: effectiveSnapshot.revenueBillions,
        netMarginPct: effectiveSnapshot.netMarginPct,
        operatingCashFlowBillions: effectiveSnapshot.operatingCashFlowBillions,
        peRatio: effectiveSnapshot.peRatio,
        roe: effectiveSnapshot.roe,
        debtToEquity: effectiveSnapshot.debtToEquity,
        dataProvider: effectiveSnapshot.dataProvider,
        timestamp: effectiveSnapshot.timestamp,
      });
    }
    if (secFacts?.available) {
      financialStatements.push({
        ticker: cleanTicker,
        source: 'SEC EDGAR XBRL CompanyFacts',
        metrics: {
          revenue: secFacts.metrics.revenue?.slice(0, 2) || [],
          netIncome: secFacts.metrics.netIncome?.slice(0, 2) || [],
          operatingCashFlow: secFacts.metrics.operatingCashFlow?.slice(0, 2) || [],
          epsDiluted: secFacts.metrics.epsDiluted?.slice(0, 2) || [],
        },
      });
    }

    const pipelineResult = await executeMultiAgentResearch({
      query: query || 'Analyze this uploaded stock chart screenshot or financial document.',
      ticker: cleanTicker,
      comparedTickers: compared,
      queryIntent,
      entityResolution,
      backtestSummary: backtestSummaryText,
      experienceLevel,
      companySnapshot: effectiveSnapshot,
      financialStatements,
      filings: mergedFilings,
      news: relevantNews,
      macroSummary:
        availableMacro ||
        'FRED_API_KEY unconfigured in current environment; macro indicators limited to World Bank/index/filing disclosures.',
      imageBase64: effectiveImageBase64,
      imageMimeType: effectiveImageMime,
      llmProvider: provider,
    });

    let persisted = null;
    if (
      userId &&
      (await resolveStorageBackend()) !== 'unavailable' &&
      !pipelineResult.needsClarification &&
      !pipelineResult.isOffTopic
    ) {
      persisted = await researchRepository
        .saveReportWithTelemetry({
          sessionId,
          userId,
          ticker: pipelineResult.ticker || cleanTicker || 'MARKET',
          query,
          pipelineResult,
          experienceLevel,
        })
        .catch(() => null);
    }

    return {
      ...pipelineResult,
      queryIntent,
      entityResolution,
      backtestForecast,
      attachmentsUsed: uploadedAttachments.map((f) => ({
        id: f.id,
        originalName: f.originalName,
        kind: f.kind,
        mimeType: f.mimeType,
        ocrUsed: Boolean(f.extractions?.[0]?.ocrUsed),
        pageCount: f.extractions?.[0]?.pageCount ?? null,
        sheetNames: f.extractions?.[0]?.sheetNamesJson || [],
      })),
      ...(persisted ? { reportId: persisted.reportId, sessionId: persisted.sessionId } : {}),
    };
  },
};
