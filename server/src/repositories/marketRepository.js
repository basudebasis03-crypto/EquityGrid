import { getPrisma, isDatabaseConnected } from '../config/prisma.js';
import {
  REFERENCE_FILINGS,
  REFERENCE_INDICES,
  REFERENCE_STOCKS,
} from '../models/referenceDataset.js';

export const marketRepository = {
  async listIndices() {
    return REFERENCE_INDICES;
  },

  async listStocks({ search = '', exchange = '', market = '', sector = '' } = {}) {
    let baseStocks = REFERENCE_STOCKS;

    if (isDatabaseConnected()) {
      const dbCompanies = await getPrisma().company
        .findMany({
          include: {
            stocks: {
              include: {
                marketData: {
                  orderBy: { marketTimestamp: 'desc' },
                  take: 1,
                },
              },
            },
          },
          take: 50,
        })
        .catch(() => []);

      if (dbCompanies.length > 0) {
        const refMap = new Map(REFERENCE_STOCKS.map((s) => [s.ticker, s]));
        baseStocks = dbCompanies.map((c) => {
          const primary = c.stocks[0];
          const latestMd = primary?.marketData?.[0];
          const ref = refMap.get(c.ticker);
          return {
            ticker: c.ticker,
            name: c.name,
            exchange: c.exchange,
            country: c.country,
            cik: c.cik,
            baseCurrency: c.currency,
            sector: c.sector,
            price: latestMd?.price ?? ref?.price ?? null,
            change: latestMd?.change ?? ref?.change ?? 0,
            changePct: latestMd?.changePct ?? ref?.changePct ?? 0,
            marketCapUsdBillions: c.marketCapUsdBillions ?? ref?.marketCapUsdBillions ?? null,
            peRatio: c.peRatio ?? ref?.peRatio ?? null,
            roe: c.roe ?? ref?.roe ?? 'Unavailable',
            debtToEquity: c.debtToEquity ?? ref?.debtToEquity ?? 'Unavailable',
            beta: c.beta ?? ref?.beta ?? null,
            revenueBillions: ref?.revenueBillions ?? null,
            netMarginPct: ref?.netMarginPct ?? 'Unavailable',
            operatingCashFlowBillions: ref?.operatingCashFlowBillions ?? null,
            dataProvider: latestMd?.dataProvider || c.dataProvider,
            freshnessStatus: latestMd?.freshnessStatus || 'HISTORICAL',
            timestamp: latestMd?.marketTimestamp?.toISOString?.() || ref?.timestamp || new Date().toISOString(),
            irUrl: c.irUrl || ref?.irUrl || null,
            summary: c.summary,
            series: latestMd?.seriesJson || ref?.series || { '1D': [], '1W': [], '1M': [], '1Y': [] },
            forecastCone: latestMd?.forecastJson || ref?.forecastCone || [],
          };
        });
      }
    }

    return baseStocks.filter((s) => {
      if (exchange && s.exchange.toUpperCase() !== exchange.toUpperCase()) return false;
      if (market && market !== 'GLOBAL' && s.country.toUpperCase() !== market.toUpperCase()) return false;
      if (sector && sector !== 'ALL' && !s.sector?.toLowerCase().includes(sector.toLowerCase())) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          s.ticker.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.sector.toLowerCase().includes(q)
        );
      }
      return true;
    });
  },

  async findStockByTicker(ticker) {
    const clean = String(ticker || '').trim().toUpperCase();
    const list = await this.listStocks();
    return list.find((s) => s.ticker === clean) || null;
  },

  async listFilingsForTicker(ticker) {
    const clean = String(ticker || '').trim().toUpperCase();
    if (!clean) return REFERENCE_FILINGS;
    return REFERENCE_FILINGS.filter((f) => f.ticker === clean);
  },
};
