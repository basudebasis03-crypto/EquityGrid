import {
  ForecastConePoint,
  MarketIndex,
  PricePoint,
  StockProfile,
  Timeframe,
  VerifiedFiling,
} from '../types';

function generateSeries(
  basePrice: number,
  count: number,
  drift: number,
  volatility: number,
  seed: number,
  labelsFn: (i: number) => string
): PricePoint[] {
  const points: PricePoint[] = [];
  let price = basePrice * (1 - drift * 0.6);
  let state = seed;

  const nextRand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const shock = (nextRand() - 0.48) * volatility;
    const open = price;
    const close = Math.max(open * 0.85, open * (1 + drift / count + shock));
    const spread = Math.abs(close - open) + open * volatility * 0.45 * nextRand();
    const high = Math.max(open, close) + spread * 0.55;
    const low = Math.max(1, Math.min(open, close) - spread * 0.45);
    const volume = Math.round(
      180000 + nextRand() * 620000 + (Math.abs(close - open) / open) * 9000000
    );

    points.push({
      label: labelsFn(i),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
    });
    price = close;
  }

  const last = points[points.length - 1];
  const scale = basePrice / last.close;
  return points.map((pt) => ({
    ...pt,
    open: Number((pt.open * scale).toFixed(2)),
    high: Number((pt.high * scale).toFixed(2)),
    low: Number((pt.low * scale).toFixed(2)),
    close: Number((pt.close * scale).toFixed(2)),
  }));
}

function generateCone(lastPrice: number, driftBias: number, volPct: number): ForecastConePoint[] {
  const horizons = ['+1W', '+2W', '+3W', '+4W'];
  return horizons.map((label, idx) => {
    const step = idx + 1;
    const median = Number((lastPrice * (1 + driftBias * step)).toFixed(2));
    const sigma1 = lastPrice * volPct * Math.sqrt(step);
    const sigma2 = sigma1 * 1.85;
    return {
      label,
      median,
      upper1SD: Number((median + sigma1).toFixed(2)),
      lower1SD: Number((median - sigma1).toFixed(2)),
      upper2SD: Number((median + sigma2).toFixed(2)),
      lower2SD: Number((median - sigma2).toFixed(2)),
    };
  });
}

function buildTimeframes(price: number, seed: number, drift1Y: number): Record<Timeframe, PricePoint[]> {
  return {
    '1D': generateSeries(price, 26, 0.006, 0.0045, seed + 1, (i) => {
      const totalMins = 9 * 60 + 15 + i * 15;
      const h = Math.floor(totalMins / 60)
        .toString()
        .padStart(2, '0');
      const m = (totalMins % 60).toString().padStart(2, '0');
      return `${h}:${m}`;
    }),
    '1W': generateSeries(price, 25, 0.018, 0.008, seed + 2, (i) => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const day = days[Math.floor(i / 5)] ?? 'Fri';
      const slot = ['09:30', '11:00', '12:30', '14:00', '15:30'][i % 5];
      return `${day} ${slot}`;
    }),
    '1M': generateSeries(price, 22, 0.032, 0.014, seed + 3, (i) => `Day ${i + 1}`),
    '1Y': generateSeries(price, 24, drift1Y, 0.028, seed + 4, (i) => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const m = months[i % 12];
      const half = i < 12 ? '25' : '26';
      return `${m} '${half}`;
    }),
  };
}

export const MARKET_INDICES: MarketIndex[] = [
  {
    id: 'sp500',
    symbol: 'S&P 500',
    name: 'US Large Companies',
    region: 'US',
    baseCurrency: 'USD',
    value: 6142.8,
    change: 24.6,
    changePct: 0.4,
    sparkline: [6080, 6095, 6090, 6108, 6115, 6122, 6119, 6131, 6138, 6142],
  },
  {
    id: 'nifty50',
    symbol: 'NIFTY 50',
    name: 'India Benchmark',
    region: 'IN',
    baseCurrency: 'INR',
    value: 24864.35,
    change: 142.8,
    changePct: 0.58,
    sparkline: [24520, 24580, 24545, 24630, 24695, 24660, 24740, 24790, 24825, 24864],
  },
];

export const STOCK_PROFILES: StockProfile[] = [
  {
    ticker: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    baseCurrency: 'USD',
    sector: 'Consumer Tech',
    price: 234.8,
    change: 2.68,
    changePct: 1.15,
    marketCapUsdBillions: 3560,
    peRatio: 34.1,
    roe: '147.2%',
    debtToEquity: '1.45',
    beta: 1.12,
    summary:
      'Global consumer hardware and digital services company driven by iPhone upgrades, App Store subscriptions, and strong cash returns.',
    series: buildTimeframes(234.8, 701, 0.18),
    forecastCone: generateCone(234.8, 0.011, 0.019),
  },
  {
    ticker: 'NVDA',
    name: 'NVIDIA Corporation',
    exchange: 'NASDAQ',
    baseCurrency: 'USD',
    sector: 'Semiconductors',
    price: 148.6,
    change: -1.45,
    changePct: -0.97,
    marketCapUsdBillions: 3640,
    peRatio: 46.2,
    roe: '91.4%',
    debtToEquity: '0.15',
    beta: 1.68,
    summary:
      'Leading designer of data-center AI chips and graphics processors powering cloud computing worldwide.',
    series: buildTimeframes(148.6, 606, 0.34),
    forecastCone: generateCone(148.6, 0.016, 0.036),
  },
  {
    ticker: 'SAP',
    name: 'SAP SE',
    exchange: 'XETRA',
    baseCurrency: 'EUR',
    sector: 'Enterprise Software',
    price: 228.4,
    change: 3.64,
    changePct: 1.62,
    marketCapUsdBillions: 288,
    peRatio: 38.4,
    roe: '13.2%',
    debtToEquity: '0.24',
    beta: 0.94,
    summary:
      'European business software leader helping global corporations manage finance, supply chains, and cloud operations.',
    series: buildTimeframes(228.4, 808, 0.24),
    forecastCone: generateCone(228.4, 0.013, 0.021),
  },
  {
    ticker: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    baseCurrency: 'INR',
    sector: 'Energy & Telecom',
    price: 1348.4,
    change: 18.65,
    changePct: 1.4,
    marketCapUsdBillions: 216,
    peRatio: 26.8,
    roe: '9.8%',
    debtToEquity: '0.41',
    beta: 1.04,
    summary:
      'Large Indian business group spanning Jio mobile networks, nationwide retail stores, fuel refining, and clean energy.',
    series: buildTimeframes(1348.4, 101, 0.14),
    forecastCone: generateCone(1348.4, 0.012, 0.021),
  },
  {
    ticker: 'TCS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    baseCurrency: 'INR',
    sector: 'IT Services',
    price: 4182.75,
    change: 52.3,
    changePct: 1.27,
    marketCapUsdBillions: 179,
    peRatio: 29.4,
    roe: '51.2%',
    debtToEquity: '0.08',
    beta: 0.78,
    summary:
      'Global IT consulting and software services provider with steady multi-year banking contracts and low debt.',
    series: buildTimeframes(4182.75, 202, 0.11),
    forecastCone: generateCone(4182.75, 0.009, 0.018),
  },
  {
    ticker: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    exchange: 'NSE',
    baseCurrency: 'INR',
    sector: 'Banking',
    price: 1764.2,
    change: -11.8,
    changePct: -0.66,
    marketCapUsdBillions: 159,
    peRatio: 18.9,
    roe: '16.4%',
    debtToEquity: 'Low',
    beta: 0.96,
    summary:
      'Major private bank focused on growing customer deposits, steady lending margins, and low bad loans.',
    series: buildTimeframes(1764.2, 303, 0.09),
    forecastCone: generateCone(1764.2, 0.006, 0.019),
  },
];

export const VERIFIED_FILINGS: VerifiedFiling[] = [
  {
    id: 'fil-aapl-1',
    citationIndex: 1,
    ticker: 'AAPL',
    docName: 'Apple Inc. Quarterly Form 10-Q Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-11-02',
    passage:
      'Services revenue rose 12.1% year-over-year to $25.0 billion while overall gross profit margin reached 46.2% on higher software and cloud mix.',
    highlightedPhrase: 'Services revenue rose 12.1% year-over-year to $25.0 billion',
  },
  {
    id: 'fil-aapl-2',
    citationIndex: 2,
    ticker: 'AAPL',
    docName: 'Apple Earnings Call Summary — Regional Demand',
    sourceType: 'Earnings Call',
    date: '2026-11-02',
    passage:
      'Hardware sales in emerging markets reached a new record, though smartphone competition in Greater China stayed elevated during the quarter.',
    highlightedPhrase: 'smartphone competition in Greater China stayed elevated',
  },
  {
    id: 'fil-nvda-1',
    citationIndex: 1,
    ticker: 'NVDA',
    docName: 'NVIDIA Form 10-Q Data Center Revenue Breakdown',
    sourceType: 'Quarterly Filing',
    date: '2026-11-20',
    passage:
      'Data Center revenue reached $30.8 billion (+112% year-over-year) as new Blackwell server shipments began scaling, with gross profit margin guidance near 73.0%.',
    highlightedPhrase: 'Data Center revenue reached $30.8 billion (+112% year-over-year)',
  },
  {
    id: 'fil-sap-1',
    citationIndex: 1,
    ticker: 'SAP',
    docName: 'SAP SE Quarterly Cloud Results Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-22',
    passage:
      'Cloud revenue climbed 25% to €4.35 billion and current cloud backlog expanded to €15.4 billion as corporate customers migrated finance systems online.',
    highlightedPhrase: 'Cloud revenue climbed 25% to €4.35 billion',
  },
  {
    id: 'fil-sap-2',
    citationIndex: 2,
    ticker: 'SAP',
    docName: 'SAP Management Outlook Update',
    sourceType: 'Earnings Call',
    date: '2026-10-22',
    passage:
      'Full-year operating profit and free cash flow outlook were raised slightly as restructuring savings offset slower European manufacturing budgets.',
    highlightedPhrase: 'Full-year operating profit and free cash flow outlook were raised',
  },
  {
    id: 'fil-rel-1',
    citationIndex: 1,
    ticker: 'RELIANCE',
    docName: 'Reliance Industries Q3 Consolidated Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-18',
    passage:
      'Jio telecom operating profit grew 16.4% year-over-year to $1.96 billion as average monthly revenue per mobile user rose to $2.41, while net debt stayed low.',
    highlightedPhrase: 'Jio telecom operating profit grew 16.4% year-over-year',
  },
  {
    id: 'fil-rel-2',
    citationIndex: 2,
    ticker: 'RELIANCE',
    docName: 'Reliance Earnings Call — Refining & Retail Segment',
    sourceType: 'Earnings Call',
    date: '2026-10-19',
    passage:
      'Fuel refining profit margins softened slightly from regional supply increases, while domestic retail store sales and solar pilot lines helped cushion results.',
    highlightedPhrase: 'Fuel refining profit margins softened slightly from regional supply increases',
  },
  {
    id: 'fil-rel-3',
    citationIndex: 3,
    ticker: 'RELIANCE',
    docName: 'Exchange Filing — Capital Spending Schedule',
    sourceType: 'Exchange Circular',
    date: '2026-11-04',
    passage:
      'Quarterly capital spending slowed to $3.69 billion after the main 5G tower rollout finished, leaving more free cash flow in the business.',
    highlightedPhrase: 'Quarterly capital spending slowed to $3.69 billion',
  },
  {
    id: 'fil-tcs-1',
    citationIndex: 1,
    ticker: 'TCS',
    docName: 'TCS Q3 Financial Results Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-10',
    passage:
      'New multi-year client contracts totaled $10.2 billion with steady 24.6% operating profit margins despite seasonal holiday slowdowns.',
    highlightedPhrase: 'New multi-year client contracts totaled $10.2 billion with steady 24.6% operating profit margins',
  },
  {
    id: 'fil-tcs-2',
    citationIndex: 2,
    ticker: 'TCS',
    docName: 'TCS Management Briefing — Banking Clients',
    sourceType: 'Earnings Call',
    date: '2026-10-11',
    passage:
      'Early signs of renewed technology spending appeared among US regional banks, though European retail clients remained cautious on new projects.',
    highlightedPhrase: 'Early signs of renewed technology spending appeared among US regional banks',
  },
  {
    id: 'fil-hdfc-1',
    citationIndex: 1,
    ticker: 'HDFCBANK',
    docName: 'HDFC Bank Q3 Investor Disclosure',
    sourceType: 'Quarterly Filing',
    date: '2026-10-21',
    passage:
      'Customer retail deposits grew 18.2% year-over-year, improving the loan-to-deposit balance while overdue loans stayed low at 1.33%.',
    highlightedPhrase: 'Customer retail deposits grew 18.2% year-over-year',
  },
  {
    id: 'fil-hdfc-2',
    citationIndex: 2,
    ticker: 'HDFCBANK',
    docName: 'Banking Sector Liquidity Update',
    sourceType: 'Regulatory Filing',
    date: '2026-11-12',
    passage:
      'Strong competition for fixed deposits keeps near-term bank lending margins steady between 3.40% and 3.48% until central bank rates ease.',
    highlightedPhrase: 'bank lending margins steady between 3.40% and 3.48%',
  },
];
