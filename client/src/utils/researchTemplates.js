export const PRELOADED_FILINGS = [
  {
    id: 'fil-aapl-1',
    citationIndex: 1,
    ticker: 'AAPL',
    docName: 'Apple Inc. Quarterly Form 10-Q Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-11-02',
    sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0000320193',
    passage:
      'Services revenue rose 12.1% year-over-year to $25.0 billion while overall gross profit margin reached 46.2% on higher software and cloud mix.',
  },
  {
    id: 'fil-aapl-2',
    citationIndex: 2,
    ticker: 'AAPL',
    docName: 'Apple Earnings Call Summary — Regional Demand',
    sourceType: 'Earnings Call',
    date: '2026-11-02',
    sourceUrl: 'https://investor.apple.com',
    passage:
      'Hardware sales in emerging markets reached a new record, though smartphone competition in Greater China stayed elevated during the quarter.',
  },
  {
    id: 'fil-nvda-1',
    citationIndex: 1,
    ticker: 'NVDA',
    docName: 'NVIDIA Form 10-Q Data Center Revenue Breakdown',
    sourceType: 'Quarterly Filing',
    date: '2026-11-20',
    sourceUrl: 'https://www.sec.gov/edgar/browse/?CIK=0001045810',
    passage:
      'Data Center revenue reached $30.8 billion (+112% year-over-year) as new Blackwell server shipments began scaling, with gross profit margin guidance near 73.0%.',
  },
  {
    id: 'fil-sap-1',
    citationIndex: 1,
    ticker: 'SAP',
    docName: 'SAP SE Quarterly Cloud Results Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-22',
    sourceUrl: 'https://www.sap.com/investors',
    passage:
      'Cloud revenue climbed 25% to €4.35 billion and current cloud backlog expanded to €15.4 billion as corporate customers migrated finance systems online.',
  },
  {
    id: 'fil-sap-2',
    citationIndex: 2,
    ticker: 'SAP',
    docName: 'SAP Management Outlook Update',
    sourceType: 'Earnings Call',
    date: '2026-10-22',
    sourceUrl: 'https://www.sap.com/investors',
    passage:
      'Full-year operating profit and free cash flow outlook were raised slightly as restructuring savings offset slower European manufacturing budgets.',
  },
  {
    id: 'fil-rel-1',
    citationIndex: 1,
    ticker: 'RELIANCE',
    docName: 'Reliance Industries Q3 Consolidated Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-18',
    sourceUrl: 'https://www.ril.com/investors/financial-reporting',
    passage:
      'Jio telecom operating profit grew 16.4% year-over-year to $1.96 billion as average monthly revenue per mobile user rose to $2.41, while net debt stayed low.',
  },
  {
    id: 'fil-rel-3',
    citationIndex: 2,
    ticker: 'RELIANCE',
    docName: 'Exchange Filing — Capital Spending Schedule',
    sourceType: 'Exchange Circular',
    date: '2026-11-04',
    sourceUrl: 'https://www.nseindia.com/get-quotes/equity?symbol=RELIANCE',
    passage:
      'Quarterly capital spending slowed to $3.69 billion after the main 5G tower rollout finished, leaving more free cash flow in the business.',
  },
  {
    id: 'fil-tcs-1',
    citationIndex: 1,
    ticker: 'TCS',
    docName: 'TCS Q3 Financial Results Filing',
    sourceType: 'Quarterly Filing',
    date: '2026-10-10',
    sourceUrl: 'https://www.tcs.com/investor-relations',
    passage:
      'New multi-year client contracts totaled $10.2 billion with steady 24.6% operating profit margins despite seasonal holiday slowdowns.',
  },
];

const byTicker = (ticker) => {
  const matched = PRELOADED_FILINGS.filter((f) => f.ticker === ticker);
  return (matched.length ? matched : PRELOADED_FILINGS.slice(0, 2)).map((f, i) => ({
    ...f,
    citationIndex: i + 1,
  }));
};

export const PRELOADED_TEMPLATES = {
  AAPL: {
    ticker: 'AAPL',
    headline: 'Apple: Rising Services Profit vs. China Phone Competition',
    forecast: {
      probability: 61,
      direction: 'OUTPERFORM',
      benchmark: 'S&P 500',
      horizon: '4 weeks',
      summary: '61% educational scenario weighting to outperform S&P 500 over 4 weeks',
      methodology: 'Reference filing & margin momentum scenario',
      dataDate: '2026-11-02',
      uncertaintyNote: 'Illustrative scenario only; sensitive to hardware upgrade cycles and Greater China share.',
    },
    debate: {
      bullAnalyst:
        '• Services revenue climbed 12.1% to $25.0 billion, lifting gross profit margin to 46.2% [1].\n• Hardware sales hit a new record across emerging markets [2].',
      bearAnalyst:
        '• Smartphone competition in Greater China stayed intense during the quarter [2].\n• At 34.1x earnings, slower hardware growth could limit quick price jumps [1].',
      riskMacroAuditor:
        '• Strong cash reserves help absorb short-term supply shifts [1].\n• Rumours of an unannounced device delay have no official filing [UNSOURCED].',
      judgeThesis:
        'Steady subscription profit growth outweighs regional phone competition, though valuation sensitivity remains elevated [1][2].',
    },
    finalAnswer:
      'Apple continues to earn more profit from digital subscriptions and cloud services ($25.0 billion, up 12.1%) [1], which keeps total margins strong at 46.2%. While phone competition in China remains tough [2], steady emerging-market demand supports a balanced positive research view.',
    rejectedClaims: ['Unfiled social chatter about sudden supply halts is [UNSOURCED].'],
  },
  TCS: {
    ticker: 'TCS',
    headline: 'TCS: $10.2B New Deals Support Steady Profit Margins',
    forecast: {
      probability: 58,
      direction: 'OUTPERFORM',
      benchmark: 'NIFTY 50',
      horizon: '4 weeks',
      summary: '58% educational scenario weighting vs NIFTY 50 over 4 weeks',
      methodology: 'Order book & operating margin stability check',
      dataDate: '2026-10-10',
      uncertaintyNote: 'Sensitive to North American and European enterprise IT spending.',
    },
    debate: {
      bullAnalyst:
        '• New client contracts reached $10.2 billion with steady 24.6% operating margins [1].\n• Low balance-sheet debt (0.08) preserves cash generation resilience [1].',
      bearAnalyst:
        '• European retail customers remain cautious on discretionary technology projects [1].\n• At 29.4x earnings, upside relies on broader global IT deal ramp-up [1].',
      riskMacroAuditor:
        '• Currency fluctuations between INR, USD, and EUR affect quarterly translation [1].\n• Rumours of an unannounced special dividend leak are [UNSOURCED].',
      judgeThesis:
        'Strong $10.2 billion contract visibility and low debt balance cautious European IT budgets [1].',
    },
    finalAnswer:
      'TCS won $10.2 billion in fresh client contracts last quarter while keeping steady 24.6% operating profit margins [1]. Unverified dividend rumours have no exchange filing [UNSOURCED].',
    rejectedClaims: ['Unannounced special dividend leak has zero exchange filing [UNSOURCED].'],
  },
  SAP: {
    ticker: 'SAP',
    headline: 'SAP: 25% Cloud Growth Backed by €15.4B Order Backlog',
    forecast: {
      probability: 64,
      direction: 'OUTPERFORM',
      benchmark: 'European Index',
      horizon: '4 weeks',
      summary: '64% educational scenario weighting vs European benchmark over 4 weeks',
      methodology: 'Cloud backlog conversion & FCF guidance check',
      dataDate: '2026-10-22',
      uncertaintyNote: 'Sensitive to European industrial IT spend and multi-year migration pace.',
    },
    debate: {
      bullAnalyst:
        '• Cloud revenue rose 25% to €4.35 billion with a €15.4 billion backlog [1].\n• Management raised its full-year operating profit and cash flow outlook [2].',
      bearAnalyst:
        '• European manufacturing customers are still cautious on IT budgets [2].\n• Valuation at 38.4x earnings leaves little room for project delays [1].',
      riskMacroAuditor:
        '• Conservative debt (0.24) and multi-year contracts stabilize earnings [1].\n• No unverified corporate takeover chatter is backed by filings [UNSOURCED].',
      judgeThesis:
        'Expanding cloud orders and higher cash flow guidance balance cautious European manufacturing demand [1][2].',
    },
    finalAnswer:
      'More large companies are moving finance software to SAP cloud tools, pushing cloud sales up 25% to €4.35 billion [1] and lifting full-year cash flow guidance [2].',
    rejectedClaims: [],
  },
  RELIANCE: {
    ticker: 'RELIANCE',
    headline: 'Reliance: Telecom Profit Growth & Lower 5G Spending',
    forecast: {
      probability: 62,
      direction: 'OUTPERFORM',
      benchmark: 'NIFTY 50',
      horizon: '4 weeks',
      summary: '62% educational scenario weighting vs NIFTY 50 over 4 weeks',
      methodology: 'Telecom ARPU growth & post-5G CapEx inflection',
      dataDate: '2026-11-04',
      uncertaintyNote: 'Subject to regional refining margins and domestic retail demand.',
    },
    debate: {
      bullAnalyst:
        '• Jio telecom profit grew 16.4% as average monthly mobile user revenue increased [1].\n• Capital spending slowed to $3.69 billion after the main 5G rollout finished [2].',
      bearAnalyst:
        '• Fuel refining profit margins softened slightly due to regional supply [1].\n• Multi-segment conglomerate structure spreads capital across diverse cycles [2].',
      riskMacroAuditor:
        '• Net debt stays low and well covered by retail and telecom cash flows [1].\n• Viral claims of a guaranteed 40% spin-off IPO gain have zero official filing [UNSOURCED].',
      judgeThesis:
        'Lower 5G spending and steady telecom growth balance softer refining margins [1][2].',
    },
    finalAnswer:
      'Reliance is seeing stronger profits from Jio telecom [1] while spending much less on 5G towers than last year [2]. Viral promises of guaranteed IPO gains have zero official proof [UNSOURCED].',
    rejectedClaims: ['"Guaranteed 40% IPO spin-off next week" — No official prospectus exists [UNSOURCED].'],
  },
};

export function buildPreloadedResearch(ticker, query) {
  const key = PRELOADED_TEMPLATES[ticker] ? ticker : 'AAPL';
  const tpl = PRELOADED_TEMPLATES[key];
  return {
    id: `preloaded-${key}`,
    query: query || `Analyze ${key} for next 4 weeks`,
    ticker: tpl.ticker,
    headline: tpl.headline,
    timestamp: 'Reference Filing',
    forecast: { ...tpl.forecast },
    debate: { ...tpl.debate },
    finalAnswer: tpl.finalAnswer,
    citedFilings: byTicker(key),
    rejectedClaims: [...tpl.rejectedClaims],
    isLiveGemini: false,
  };
}

export function buildInitialChatSessions() {
  return [
    {
      id: 'hist-aapl-services',
      title: 'Apple Services & Margin Check',
      category: 'Stock Outlooks',
      ticker: 'AAPL',
      updatedAt: 'Sample',
      isPreloaded: true,
      analyses: [buildPreloadedResearch('AAPL', 'Analyze AAPL services growth and margins')],
    },
    {
      id: 'hist-tcs-outlook',
      title: 'TCS 4-Week Outlook',
      category: 'Stock Outlooks',
      ticker: 'TCS',
      updatedAt: 'Sample',
      isPreloaded: true,
      analyses: [buildPreloadedResearch('TCS', 'Analyze TCS for next 4 weeks')],
    },
    {
      id: 'hist-sap-cloud',
      title: 'SAP Cloud Growth Review',
      category: 'Risk & Sector Checks',
      ticker: 'SAP',
      updatedAt: 'Sample',
      isPreloaded: true,
      analyses: [buildPreloadedResearch('SAP', 'Review SAP cloud backlog and European demand risk')],
    },
    {
      id: 'hist-reliance-q3',
      title: 'Reliance Q3 Filings',
      category: 'Filing Checks',
      ticker: 'RELIANCE',
      updatedAt: 'Sample',
      isPreloaded: true,
      analyses: [buildPreloadedResearch('RELIANCE', 'Verify Reliance Q3 filings and spending outlook')],
    },
  ];
}
