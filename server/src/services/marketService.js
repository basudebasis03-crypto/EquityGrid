import { marketRepository } from '../repositories/marketRepository.js';
import { marketQuoteProvider } from '../providers/marketQuoteProvider.js';
import {
  fetchSecCompanyFacts,
  fetchSecSubmissions,
  lookupCikByTicker,
} from '../data-sources/secEdgarSource.js';
import { lookupOpenFigi } from '../data-sources/openFigiSource.js';
import { fetchMacroOverview } from '../data-sources/fredSource.js';
import { fetchWorldBankMacro } from '../data-sources/worldBankSource.js';
import { resolveEntityFromQuery } from '../data-sources/entityResolver.js';
import { fetchIndianDisclosures } from '../data-sources/indianDisclosuresSource.js';
import { DATA_SOURCE_CATALOG } from '../data-sources/dataSourceRegistry.js';
import { buildMultiHorizonForecast } from './forecastingService.js';
import { ApiError } from '../utils/apiError.js';

export const marketService = {
  async getMarketOverview({ search = '', exchange = '', market = '', sector = '' } = {}) {
    const [indices, stocks] = await Promise.all([
      marketRepository.listIndices(),
      marketRepository.listStocks({ search, exchange, market }),
    ]);
    const filteredStocks = sector
      ? stocks.filter((s) => s.sector.toLowerCase().includes(sector.toLowerCase()))
      : stocks;
    return {
      indices,
      stocks: filteredStocks,
      quoteProvider: marketQuoteProvider.getMetadata(),
    };
  },

  async searchCompanies(query = '') {
    const entity = resolveEntityFromQuery(query);
    const effectiveQuery = entity.ticker || query;
    const localMatches = await marketRepository.listStocks({ search: effectiveQuery });
    let secMatch = null;
    const clean = String(effectiveQuery || '').trim().toUpperCase();
    if (clean && /^[A-Z0-9.-]{1,12}$/.test(clean) && localMatches.length === 0) {
      secMatch = await lookupCikByTicker(clean).catch(() => null);
    }
    return {
      companies: localMatches,
      secRegistryMatch: secMatch,
      entityResolution: entity.resolutionNote ? entity : null,
    };
  },

  async getStockDetail(symbol) {
    const clean = String(symbol || '').trim().toUpperCase();
    const local = await marketRepository.findStockByTicker(clean);

    const [liveQuote, figiLookup] = await Promise.all([
      marketQuoteProvider.fetchQuote(clean, local?.exchange || 'NASDAQ').catch(() => null),
      lookupOpenFigi(clean).catch(() => ({ available: false, instruments: [] })),
    ]);

    if (!local && !liveQuote && !figiLookup.available) {
      throw ApiError.notFound(`No market instrument or verified profile found for "${clean}".`);
    }

    return {
      stock: local
        ? {
            ...local,
            ...(liveQuote
              ? {
                  price: liveQuote.price,
                  change: liveQuote.change,
                  changePct: liveQuote.changePct,
                  dataProvider: liveQuote.dataProvider,
                  freshnessStatus: liveQuote.freshnessStatus,
                  timestamp: liveQuote.marketTimestamp,
                  sourceUrl: liveQuote.sourceUrl,
                }
              : {}),
          }
        : {
            ticker: clean,
            name: figiLookup.instruments?.[0]?.name || clean,
            exchange: liveQuote?.exchange || figiLookup.instruments?.[0]?.exchCode || 'UNKNOWN',
            baseCurrency: liveQuote?.currency || 'USD',
            sector: figiLookup.instruments?.[0]?.marketSector || 'Equities',
            price: liveQuote?.price ?? null,
            change: liveQuote?.change ?? null,
            changePct: liveQuote?.changePct ?? null,
            marketCapUsdBillions: null,
            peRatio: null,
            roe: 'Unavailable',
            debtToEquity: 'Unavailable',
            beta: null,
            dataProvider: liveQuote?.dataProvider || 'OpenFIGI',
            freshnessStatus: liveQuote?.freshnessStatus || 'HISTORICAL',
            timestamp: liveQuote?.marketTimestamp || new Date().toISOString(),
            summary: 'Metadata resolved via OpenFIGI; attach licensed quote provider or SEC CIK for full series.',
            series: { '1D': [], '1W': [], '1M': [], '1Y': [] },
            forecastCone: [],
          },
      openFigi: figiLookup,
      quoteProvider: marketQuoteProvider.getMetadata(),
    };
  },

  async getCompanyFilings(symbol) {
    const clean = String(symbol || '').trim().toUpperCase();
    const [localFilings, stock] = await Promise.all([
      marketRepository.listFilingsForTicker(clean),
      marketRepository.findStockByTicker(clean),
    ]);

    const isIndian = stock?.exchange === 'NSE' || stock?.exchange === 'BSE' || ['RELIANCE', 'TCS', 'HDFCBANK'].includes(clean);

    const [secData, indiaData] = await Promise.all([
      !isIndian || stock?.cik
        ? fetchSecSubmissions(stock?.cik || clean, 10).catch((err) => ({
            available: false,
            provider: 'SEC EDGAR',
            reason: err.message,
            filings: [],
          }))
        : Promise.resolve({ available: false, provider: 'SEC EDGAR', filings: [], reason: 'Non-US issuer' }),
      isIndian
        ? fetchIndianDisclosures(clean).catch((err) => ({
            available: false,
            provider: 'NSE / BSE Official Disclosures',
            reason: err.message,
            disclosures: [],
          }))
        : Promise.resolve(null),
    ]);

    return {
      ticker: clean,
      referenceFilings: localFilings,
      secEdgar: secData,
      indianDisclosures: indiaData,
    };
  },

  async getCompanyFinancials(symbol) {
    const clean = String(symbol || '').trim().toUpperCase();
    const stock = await marketRepository.findStockByTicker(clean);

    const secFacts = await fetchSecCompanyFacts(stock?.cik || clean).catch((err) => ({
      available: false,
      provider: 'SEC EDGAR XBRL CompanyFacts',
      reason: err.message,
      metrics: {},
    }));

    return {
      ticker: clean,
      snapshot: stock
        ? {
            name: stock.name,
            exchange: stock.exchange,
            currency: stock.baseCurrency,
            marketCapUsdBillions: stock.marketCapUsdBillions,
            peRatio: stock.peRatio,
            roe: stock.roe,
            debtToEquity: stock.debtToEquity,
            revenueBillions: stock.revenueBillions,
            netMarginPct: stock.netMarginPct,
            operatingCashFlowBillions: stock.operatingCashFlowBillions,
            dataProvider: stock.dataProvider,
            freshnessStatus: stock.freshnessStatus,
            timestamp: stock.timestamp,
          }
        : null,
      secXbrlFacts: secFacts,
    };
  },

  async compareCompanies(tickers = []) {
    const unique = Array.from(new Set(tickers.map((t) => String(t).trim().toUpperCase()).filter(Boolean))).slice(0, 5);
    const items = await Promise.all(unique.map((t) => marketRepository.findStockByTicker(t)));
    return items.filter(Boolean).map((s) => ({
      ticker: s.ticker,
      name: s.name,
      exchange: s.exchange,
      baseCurrency: s.baseCurrency,
      sector: s.sector,
      price: s.price,
      changePct: s.changePct,
      marketCapUsdBillions: s.marketCapUsdBillions,
      peRatio: s.peRatio,
      roe: s.roe,
      debtToEquity: s.debtToEquity,
      beta: s.beta,
      revenueBillions: s.revenueBillions,
      netMarginPct: s.netMarginPct,
      operatingCashFlowBillions: s.operatingCashFlowBillions,
      dataProvider: s.dataProvider,
      freshnessStatus: s.freshnessStatus,
      timestamp: s.timestamp,
    }));
  },

  async getStockHistory(symbol, timeframe = '1Y') {
    const detail = await this.getStockDetail(symbol);
    const stock = detail.stock;
    const validTf = ['1D', '1W', '1M', '1Y'].includes(String(timeframe).toUpperCase())
      ? String(timeframe).toUpperCase()
      : '1Y';
    const points = stock?.series?.[validTf] || [];
    const forecast = buildMultiHorizonForecast({
      ticker: stock.ticker,
      currency: stock.baseCurrency || 'USD',
      series: stock?.series?.['1Y'] || points,
      dataProvider: stock.dataProvider,
      freshnessStatus: stock.freshnessStatus,
      timestamp: stock.timestamp,
    });
    return {
      ticker: stock.ticker,
      name: stock.name,
      exchange: stock.exchange,
      currency: stock.baseCurrency,
      timeframe: validTf,
      dataProvider: stock.dataProvider,
      freshnessStatus: stock.freshnessStatus,
      timestamp: stock.timestamp,
      points,
      forecast,
    };
  },

  async getMacroIndicators() {
    const [fredIndicators, worldBank] = await Promise.all([
      fetchMacroOverview(),
      fetchWorldBankMacro(['IND', 'USA']).catch(() => ({ available: false, indicators: [] })),
    ]);
    return {
      provider: 'FRED & World Bank Open Data',
      attribution: 'Sources: Federal Reserve Bank of St. Louis (FRED) & World Bank Open Data',
      indicators: fredIndicators,
      worldBankIndicators: worldBank.indicators || [],
    };
  },

  getDataSourcesCatalog() {
    return DATA_SOURCE_CATALOG;
  },
};
