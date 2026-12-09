import { ChatSession, ResearchAnalysis } from '../types';
import { VERIFIED_FILINGS } from './marketData';

const byIds = (ids: string[]) => VERIFIED_FILINGS.filter((f) => ids.includes(f.id));

interface PreloadedTemplate {
  ticker: string;
  headline: string;
  forecast: {
    probability: number;
    direction: 'OUTPERFORM' | 'NEUTRAL' | 'UNDERPERFORM';
    benchmark: string;
    horizon: string;
    summary: string;
  };
  debate: {
    bullAnalyst: string;
    bearAnalyst: string;
    riskMacroAuditor: string;
    judgeThesis: string;
  };
  finalAnswer: string;
  rejectedClaims: string[];
  filingIds: string[];
}

export const PRELOADED_TEMPLATES: Record<string, PreloadedTemplate> = {
  AAPL: {
    ticker: 'AAPL',
    headline: 'Apple: Rising Services Profit vs. China Phone Competition',
    forecast: {
      probability: 61,
      direction: 'OUTPERFORM',
      benchmark: 'S&P 500',
      horizon: '4 weeks',
      summary: '61% chance to beat S&P 500 over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• Services revenue climbed 12.1% to $25.0 billion, lifting gross profit margin to 46.2% [1].\n• Hardware sales hit a new record across emerging markets [2].',
      bearAnalyst:
        '• Smartphone competition in Greater China stayed intense during the quarter [2].\n• At 34.1x earnings, slower hardware growth could limit quick price jumps [1].',
      riskMacroAuditor:
        '• Strong cash reserves help absorb short-term supply shifts [1].\n• Rumours of an unannounced device delay have no official filing [UNSOURCED].',
      judgeThesis:
        'Steady subscription profit growth outweighs regional phone competition, giving Apple a 61% chance to outperform the S&P 500 over 4 weeks [1][2].',
    },
    finalAnswer:
      'Apple continues to earn more profit from digital subscriptions and cloud services ($25.0 billion, up 12.1%) [1], which keeps total margins strong at 46.2%. While phone competition in China remains tough [2], steady emerging-market demand supports a moderately positive 4-week outlook.',
    rejectedClaims: ['Unfiled social chatter about sudden supply halts is [UNSOURCED].'],
    filingIds: ['fil-aapl-1', 'fil-aapl-2'],
  },
  NVDA: {
    ticker: 'NVDA',
    headline: 'NVIDIA: $30.8B AI Data Center Surge vs. High Expectations',
    forecast: {
      probability: 57,
      direction: 'OUTPERFORM',
      benchmark: 'S&P 500',
      horizon: '4 weeks',
      summary: '57% chance to beat S&P 500 over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• Data Center sales reached $30.8 billion (+112% year-over-year) as new server chips shipped [1].\n• Gross profit margin remains strong near 73.0% during early production ramp [1].',
      bearAnalyst:
        '• At 46.2x earnings, the stock price reflects very high investor expectations [1].\n• Any slowdown in cloud company spending could cause sharp daily swings [1].',
      riskMacroAuditor:
        '• Low debt (0.15) keeps the balance sheet healthy [1].\n• Unverified online claims of a sudden chip recall lack any company disclosure [UNSOURCED].',
      judgeThesis:
        'Powerful server chip demand supports a 57% chance of outperforming the index, though high valuation keeps volatility elevated [1].',
    },
    finalAnswer:
      'NVIDIA posted $30.8 billion in data center revenue (+112%) as new Blackwell chips began shipping [1]. Profit margins stay high near 73.0%, though the stock moves sharply around cloud spending news. Social rumours of an unannounced recall have no official backing [UNSOURCED].',
    rejectedClaims: ['Social rumour claiming unannounced chip recalls has zero filing [UNSOURCED].'],
    filingIds: ['fil-nvda-1'],
  },
  SAP: {
    ticker: 'SAP',
    headline: 'SAP: 25% Cloud Growth Backed by €15.4B Order Backlog',
    forecast: {
      probability: 64,
      direction: 'OUTPERFORM',
      benchmark: 'Market Index',
      horizon: '4 weeks',
      summary: '64% chance to beat European benchmark over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• Cloud revenue rose 25% to €4.35 billion with a €15.4 billion backlog [1].\n• Management raised its full-year operating profit and cash flow outlook [2].',
      bearAnalyst:
        '• European manufacturing customers are still cautious on IT budgets [2].\n• Valuation at 38.4x earnings leaves little room for project delays [1].',
      riskMacroAuditor:
        '• Conservative debt (0.24) and multi-year contracts stabilize earnings [1].\n• No unverified corporate takeover chatter is backed by filings [UNSOURCED].',
      judgeThesis:
        'Expanding cloud orders and higher cash flow guidance give SAP a 64% probability of beating its benchmark over the next 4 weeks [1][2].',
    },
    finalAnswer:
      'More large companies are moving their finance software to SAP cloud tools, pushing cloud sales up 25% to €4.35 billion [1] and lifting full-year cash flow guidance [2]. Caution among European factory clients remains the main watchpoint.',
    rejectedClaims: [],
    filingIds: ['fil-sap-1', 'fil-sap-2'],
  },
  RELIANCE: {
    ticker: 'RELIANCE',
    headline: 'Reliance: Telecom Profit Growth & Lower 5G Spending',
    forecast: {
      probability: 62,
      direction: 'OUTPERFORM',
      benchmark: 'NIFTY 50',
      horizon: '4 weeks',
      summary: '62% chance to beat NIFTY 50 over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• Jio telecom profit grew 16.4% as average monthly mobile user revenue increased [1].\n• Capital spending slowed to $3.69 billion after the main 5G rollout finished [3].',
      bearAnalyst:
        '• Fuel refining profit margins softened slightly due to regional supply [2].\n• Overall upside stays measured until fuel margins recover [2].',
      riskMacroAuditor:
        '• Net debt stays low and well covered by retail and telecom cash flows [1].\n• Viral claims of a guaranteed 40% spin-off IPO gain have zero official filing [UNSOURCED].',
      judgeThesis:
        'Lower 5G spending and steady telecom growth outweigh softer refining margins, supporting a 62% chance to beat the index over 4 weeks [1][3].',
    },
    finalAnswer:
      'Reliance is seeing stronger profits from Jio telecom [1] while spending much less on 5G towers than last year [3], leaving more cash in the business. Fuel refining softened slightly [2], and viral promises of guaranteed IPO gains have zero official proof [UNSOURCED].',
    rejectedClaims: ['"Guaranteed 40% IPO spin-off next week" — No official prospectus exists [UNSOURCED].'],
    filingIds: ['fil-rel-1', 'fil-rel-2', 'fil-rel-3'],
  },
  TCS: {
    ticker: 'TCS',
    headline: 'TCS: $10.2B New Deals Support Steady Profit Margins',
    forecast: {
      probability: 58,
      direction: 'OUTPERFORM',
      benchmark: 'NIFTY 50',
      horizon: '4 weeks',
      summary: '58% chance to beat NIFTY 50 over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• New client contracts reached $10.2 billion with steady 24.6% operating margins [1].\n• US banking clients are slowly resuming technology upgrades [2].',
      bearAnalyst:
        '• European retail customers remain cautious on big new projects [2].\n• At 29.4x earnings, faster gains need stronger European demand [2].',
      riskMacroAuditor:
        '• Very low debt (0.08) and high cash generation cushion market dips [1].\n• Rumours of an unannounced special dividend leak are [UNSOURCED].',
      judgeThesis:
        'Strong $10.2 billion contract visibility and low debt support a 58% probability of modest outperformance over 4 weeks [1][2].',
    },
    finalAnswer:
      'TCS won $10.2 billion in fresh client contracts last quarter while keeping steady 24.6% operating profit margins [1]. US bank clients are beginning to spend again, though Europe remains cautious [2]. Unverified dividend rumours have no filing [UNSOURCED].',
    rejectedClaims: ['Unannounced special dividend leak has zero exchange filing [UNSOURCED].'],
    filingIds: ['fil-tcs-1', 'fil-tcs-2'],
  },
  HDFCBANK: {
    ticker: 'HDFCBANK',
    headline: 'HDFC Bank: Strong Deposit Growth vs. Steady Lending Margins',
    forecast: {
      probability: 53,
      direction: 'NEUTRAL',
      benchmark: 'NIFTY 50',
      horizon: '4 weeks',
      summary: '53% chance to track inline with NIFTY 50 over 4 weeks',
    },
    debate: {
      bullAnalyst:
        '• Customer deposits grew 18.2%, improving the loan-to-deposit balance [1].\n• Overdue loans stayed very low at 1.33% [1].',
      bearAnalyst:
        '• Competition for customer deposits keeps lending margins tight at 3.40%–3.48% [2].\n• Margin expansion waits for central bank interest rate cuts [2].',
      riskMacroAuditor:
        '• Strong capital reserves protect against loan losses [1].\n• Rumours of sudden regulatory penalties lack any disclosure [UNSOURCED].',
      judgeThesis:
        'Healthy deposit growth balances tight near-term lending margins, pointing to a 53% neutral outlook over 4 weeks [1][2].',
    },
    finalAnswer:
      'HDFC Bank grew customer deposits by 18.2% and kept overdue loans very low at 1.33% [1]. Because banks are competing for deposits with higher rates, lending profit margins remain steady at 3.40%–3.48% [2].',
    rejectedClaims: ['Unverified chatter claiming sudden bank penalties is [UNSOURCED].'],
    filingIds: ['fil-hdfc-1', 'fil-hdfc-2'],
  },
};

export function buildPreloadedResearch(
  ticker: string,
  query?: string
): ResearchAnalysis {
  const key = PRELOADED_TEMPLATES[ticker] ? ticker : 'AAPL';
  const tpl = PRELOADED_TEMPLATES[key];
  return {
    id: `preloaded-${key}`,
    query: query || `Analyze ${key} for next 4 weeks`,
    ticker: tpl.ticker,
    headline: tpl.headline,
    timestamp: 'Verified Filing',
    forecast: { ...tpl.forecast },
    debate: { ...tpl.debate },
    finalAnswer: tpl.finalAnswer,
    citedFilings: byIds(tpl.filingIds),
    rejectedClaims: [...tpl.rejectedClaims],
    isLiveGemini: false,
  };
}

export function buildInitialChatSessions(): ChatSession[] {
  return [
    {
      id: 'hist-aapl-services',
      title: 'Apple Services & Margin Check',
      category: 'Stock Outlooks',
      ticker: 'AAPL',
      updatedAt: 'Today',
      isPreloaded: true,
      analyses: [
        buildPreloadedResearch('AAPL', 'Analyze AAPL services growth and margins'),
      ],
    },
    {
      id: 'hist-tcs-outlook',
      title: 'TCS 4-Week Outlook',
      category: 'Stock Outlooks',
      ticker: 'TCS',
      updatedAt: 'Today',
      isPreloaded: true,
      analyses: [
        buildPreloadedResearch('TCS', 'Analyze TCS for next 4 weeks'),
      ],
    },
    {
      id: 'hist-sap-cloud',
      title: 'SAP Cloud Growth Review',
      category: 'Risk & Sector Checks',
      ticker: 'SAP',
      updatedAt: 'Yesterday',
      isPreloaded: true,
      analyses: [
        buildPreloadedResearch('SAP', 'Review SAP cloud backlog and European demand risk'),
      ],
    },
    {
      id: 'hist-reliance-q3',
      title: 'Reliance Q3 Filings',
      category: 'Filing Checks',
      ticker: 'RELIANCE',
      updatedAt: '2d ago',
      isPreloaded: true,
      analyses: [
        buildPreloadedResearch('RELIANCE', 'Verify Reliance Q3 filings and spending outlook'),
      ],
    },
  ];
}
