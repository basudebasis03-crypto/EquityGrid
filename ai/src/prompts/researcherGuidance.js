/**
 * EquityGrid 10-Step Researcher Guidance Curriculum
 * Teaches users HOW to research a company independently across Beginner, Intermediate, and Advanced levels.
 * Explicitly separates educational research frameworks from individualized investment advice.
 */

export const RESEARCHER_GUIDANCE_STEPS = [
  {
    step: 1,
    title: 'Identify the company and its business model',
    whatToExamine: 'Core products/services, primary customer segments, geographic revenue mix, and how the business actually makes money.',
    whyItMatters: 'You cannot judge financial results or industry news unless you understand what drives customer demand and pricing power.',
    whereToFind: 'Company Investor Relations overview, SEC Form 10-K (Item 1: Business), or Indian Annual Report MD&A.',
    indicators: ['Revenue Mix %', 'Geographic Split', 'Customer Segment Growth'],
    nextQuestions: [
      'Which single product or service drives the majority of revenue?',
      'Is revenue recurring (subscriptions/contracts) or one-time hardware/project sales?',
    ],
    levels: {
      BEGINNER: 'Start by explaining in two plain sentences what the company sells, who buys it, and why customers pick it over competitors.',
      INTERMEDIATE: 'Break revenue down by operating segment and geography to identify the primary profit engine versus slower legacy divisions.',
      ADVANCED: 'Assess unit economics, switching costs, customer retention cohorts, and regulatory moat sustainability across jurisdictions.',
    },
    officialSources: [
      { label: 'SEC EDGAR Company Search', url: 'https://www.sec.gov/edgar/searchedgar/companysearch' },
      { label: 'NSE Corporate Filings', url: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements' },
    ],
  },
  {
    step: 2,
    title: 'Read the latest annual report',
    whatToExamine: 'Full-year audited financial performance, management discussion & analysis (MD&A), capital allocation strategy, and auditor notes.',
    whyItMatters: 'Annual reports provide audited context and multi-year strategic commentary that short-term headlines omit.',
    whereToFind: 'SEC Form 10-K (US), BSE/NSE Annual Reports (India), or Frankfurt/EU corporate filings.',
    indicators: ['Audited Revenue', 'Net Income', 'Capital Expenditure (CapEx)', 'Auditor Opinion'],
    nextQuestions: [
      'Did management meet the operational priorities stated in last year’s annual report?',
      'Are there any accounting policy changes or contingent liabilities in the footnotes?',
    ],
    levels: {
      BEGINNER: 'Focus on the Management Discussion section and summary financial table rather than trying to read every accounting footnote.',
      INTERMEDIATE: 'Compare MD&A growth drivers against segment margins and multi-year capital allocation priorities (R&D, CapEx, buybacks, dividends).',
      ADVANCED: 'Scrutinize revenue recognition footnotes, off-balance-sheet commitments, goodwill impairment tests, and working-capital adjustments.',
    },
    officialSources: [
      { label: 'SEC EDGAR 10-K API Docs', url: 'https://www.sec.gov/search-filings/edgar-application-programming-interfaces' },
      { label: 'BSE India Corporates', url: 'https://www.bseindia.com/corporates/ann.html' },
    ],
  },
  {
    step: 3,
    title: 'Examine quarterly revenue and profitability',
    whatToExamine: 'Year-over-year (YoY) and quarter-over-quarter (QoQ) revenue growth, gross profit margin, operating margin, and net margin.',
    whyItMatters: 'Revenue growth without healthy profit margins can signal heavy discounting or rising input costs.',
    whereToFind: 'Form 10-Q (US) or Quarterly Unaudited/Limited-Review Results (NSE/BSE Regulation 33 filings).',
    indicators: ['Revenue YoY %', 'Gross Margin %', 'Operating Margin %', 'Net Margin %'],
    nextQuestions: [
      'Are margins expanding because of higher-value software/services mix, or shrinking from price competition?',
      'Is quarterly softness seasonal or structural?',
    ],
    levels: {
      BEGINNER: 'Check whether sales grew compared to the same quarter last year and whether the company kept more cents of profit per dollar/rupee of sales.',
      INTERMEDIATE: 'Separate gross margin changes (pricing/COGS) from operating margin leverage (SG&A and R&D discipline).',
      ADVANCED: 'Adjust reported margins for one-time restructuring charges, FX headwinds, and stock-based compensation dilution.',
    },
    officialSources: [
      { label: 'SEC EDGAR Company Facts', url: 'https://www.sec.gov/search-filings/edgar-application-programming-interfaces' },
    ],
  },
  {
    step: 4,
    title: 'Examine operating cash flow and debt',
    whatToExamine: 'Cash generated from core operations (OCF), free cash flow (FCF), total debt vs. cash reserves, and interest coverage.',
    whyItMatters: 'Accounting profits can look healthy while cash drains out; strong cash flow and manageable debt keep a business resilient in downturns.',
    whereToFind: 'Consolidated Statement of Cash Flows and Balance Sheet in Form 10-Q / 10-K or quarterly results.',
    indicators: ['Operating Cash Flow', 'Free Cash Flow', 'Debt-to-Equity', 'Cash & Equivalents'],
    nextQuestions: [
      'Is operating cash flow consistently close to or higher than net income?',
      'Can cash reserves and annual cash flow comfortably cover upcoming debt maturities?',
    ],
    levels: {
      BEGINNER: 'Check if real cash coming into the bank from daily operations exceeds what the company spends on equipment and debt interest.',
      INTERMEDIATE: 'Evaluate FCF conversion (FCF / Net Income) and Net Debt / EBITDA across economic cycles.',
      ADVANCED: 'Analyze debt maturity schedules, floating vs. fixed rate exposure, lease obligations, and working capital days (DSO/DIO/DPO).',
    },
    officialSources: [
      { label: 'FRED Interest Rate Data', url: 'https://fred.stlouisfed.org/docs/api/fred/' },
    ],
  },
  {
    step: 5,
    title: 'Compare the company with competitors',
    whatToExamine: 'Relative growth rates, profit margins, return on equity (ROE), balance-sheet leverage, and valuation multiples against sector peers.',
    whyItMatters: 'A 15% margin looks strong in grocery retail but weak in enterprise software; peer comparison reveals true competitive execution.',
    whereToFind: 'EquityGrid Market Research Comparison tool + peer quarterly filings.',
    indicators: ['Peer Revenue Growth', 'Peer Operating Margin', 'ROE Comparison', 'P/E Ratio'],
    nextQuestions: [
      'Is the company gaining or losing market share relative to its closest 2–3 competitors?',
      'Does a higher valuation multiple reflect genuinely superior profitability and growth?',
    ],
    levels: {
      BEGINNER: 'Compare two companies in the same industry side-by-side on revenue growth, profit margin, and debt level.',
      INTERMEDIATE: 'Benchmark ROE, operating margin, and EV/Sales or P/E across 3+ peers within the same sector and currency adjusted.',
      ADVANCED: 'Compare ROIC vs. WACC spreads, incremental margin trends, and competitive moat durability across regional peers.',
    },
    officialSources: [
      { label: 'OpenFIGI Security Mapping', url: 'https://www.openfigi.com/api/documentation' },
    ],
  },
  {
    step: 6,
    title: 'Examine official company announcements',
    whatToExamine: 'Material event disclosures (Form 8-K, NSE/BSE corporate announcements), management changes, M&A, and dividend/buyback notices.',
    whyItMatters: 'Official exchange announcements separate verifiable corporate facts from unconfirmed social media rumours.',
    whereToFind: 'SEC EDGAR 8-K stream, NSE/BSE Corporate Announcements, and Company Investor Relations press releases.',
    indicators: ['Material Event Filings', 'Regulatory Notices', 'Guidance Updates'],
    nextQuestions: [
      'Is a viral market headline backed by an actual 8-K or exchange circular?',
      'Did management revise full-year revenue or margin guidance?',
    ],
    levels: {
      BEGINNER: 'Before believing breaking stock news on social media, check whether the company filed an official announcement with the exchange.',
      INTERMEDIATE: 'Cross-reference news summaries against the exact primary disclosure date, filing number, and quoted metrics.',
      ADVANCED: 'Track subtle language changes across consecutive guidance updates, insider 10b5-1 disclosures, and regulatory correspondence.',
    },
    officialSources: [
      { label: 'SEC Form 8-K Current Reports', url: 'https://www.sec.gov/edgar/searchedgar/companysearch' },
      { label: 'NSE Announcements', url: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements' },
    ],
  },
  {
    step: 7,
    title: 'Understand market and sector risks',
    whatToExamine: 'Macroeconomic sensitivity (interest rates, inflation, FX), customer/supplier concentration, regulatory scrutiny, and historical volatility.',
    whyItMatters: 'Even well-managed companies can experience sharp drawdowns when sector cycles turn or macro rates shift.',
    whereToFind: 'Form 10-K Item 1A (Risk Factors), FRED Macro Indicators, and EquityGrid Risk Analysis panel.',
    indicators: ['Beta / Volatility', 'Interest Rate Trend', 'Concentration Risk', 'FX Exposure'],
    nextQuestions: [
      'How sensitive is customer demand to higher interest rates or slower enterprise IT budgets?',
      'Does a single region or customer account for more than 10%–20% of revenue?',
    ],
    levels: {
      BEGINNER: 'List the top 3 external things that could hurt sales (for example: higher interest rates, stronger competitors, or supply shortages).',
      INTERMEDIATE: 'Connect macro series (policy rates, CPI inflation) and stock beta to sector sensitivity and margin durability.',
      ADVANCED: 'Stress-test revenue and valuation multiples under rate shock, FX translation, and gross margin compression scenarios.',
    },
    officialSources: [
      { label: 'St. Louis Fed FRED', url: 'https://fred.stlouisfed.org/' },
    ],
  },
  {
    step: 8,
    title: 'Review valuation assumptions',
    whatToExamine: 'What growth rate, margin profile, and discount rate are implied by today’s stock price and P/E multiple.',
    whyItMatters: 'A great business can still underperform expectations if its starting price already assumes flawless multi-year execution.',
    whereToFind: 'Current market price, diluted EPS, free cash flow yield, and historical multiple ranges.',
    indicators: ['P/E Ratio', 'FCF Yield', 'Implied Growth Expectations'],
    nextQuestions: [
      'What happens to the valuation multiple if revenue growth slows by 5 percentage points?',
      'Are valuation multiples above or below the company’s own 5-year history?',
    ],
    levels: {
      BEGINNER: 'Think of P/E as how many years of current annual profit you are paying for each share, and check why the market expects higher or lower growth.',
      INTERMEDIATE: 'Compare current P/E and FCF yield against growth rate expectations and sector medians.',
      ADVANCED: 'Run reverse-DCF sensitivity checks on terminal operating margins, reinvestment rate, and equity risk premium assumptions.',
    },
    officialSources: [
      { label: 'SEC Investor Education', url: 'https://www.investor.gov/' },
    ],
  },
  {
    step: 9,
    title: 'Examine bullish and bearish arguments',
    whatToExamine: 'Strongest evidence-backed reasons the business could outperform versus strongest evidence-backed reasons it could struggle.',
    whyItMatters: 'Actively steelmanning the opposite viewpoint prevents confirmation bias and emotional decision-making.',
    whereToFind: 'EquityGrid Bull vs. Bear vs. Risk Multi-Agent Debate + verified filing passages.',
    indicators: ['Verified Bull Catalysts', 'Verified Bear Risks', 'Contradictions & Evidence Quality'],
    nextQuestions: [
      'Which single assumption would invalidate the bullish thesis?',
      'Are bearish concerns already reflected in the current market valuation?',
    ],
    levels: {
      BEGINNER: 'Write down two factual reasons the business is doing well and two factual risks before forming any opinion.',
      INTERMEDIATE: 'Weigh each Bull and Bear point by primary filing evidence strength rather than headline sentiment.',
      ADVANCED: 'Identify key falsifiable milestones over the next 2–4 quarters that would resolve the core bull-bear debate.',
    },
    officialSources: [
      { label: 'SEBI Investor Education', url: 'https://investor.sebi.gov.in/' },
    ],
  },
  {
    step: 10,
    title: 'Form an independent research conclusion',
    whatToExamine: 'Synthesize confirmed facts, unresolved uncertainties, missing data gaps, and your personal risk tolerance—keeping education separate from advice.',
    whyItMatters: 'Sound financial research ends with an honest record of what is verified, what remains unknown, and what to monitor next.',
    whereToFind: 'EquityGrid Balanced Conclusion, Missing Information log, and Paper Portfolio risk simulation.',
    indicators: ['Evidence Coverage', 'Missing Data Gaps', 'Portfolio Concentration Check'],
    nextQuestions: [
      'What specific metric or upcoming filing date will I check next quarter?',
      'Does adding this sector in a paper simulation keep my sector concentration within prudent limits?',
    ],
    levels: {
      BEGINNER: 'Summarize what you learned in plain words, note what data is still missing, and test position sizing in a virtual paper portfolio first.',
      INTERMEDIATE: 'Document a clear thesis with falsifiable quarterly checkpoints and position-sizing limits.',
      ADVANCED: 'Maintain an audit trail of assumptions, base/bull/bear scenario weights, and correlation impact on overall portfolio drawdown.',
    },
    officialSources: [
      { label: 'SEC Investor.gov Tools', url: 'https://www.investor.gov/introduction-investing' },
      { label: 'SEBI Registered Entities Info', url: 'https://www.sebi.gov.in/' },
    ],
  },
];

export function getGuidanceForLevel(level = 'BEGINNER') {
  const normalized = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(String(level).toUpperCase())
    ? String(level).toUpperCase()
    : 'BEGINNER';

  return {
    level: normalized,
    educationalNotice:
      'This 10-step framework provides general financial research education. It does not recommend buying or selling any security and is not individualized investment advice.',
    steps: RESEARCHER_GUIDANCE_STEPS.map((s) => ({
      step: s.step,
      title: s.title,
      whatToExamine: s.whatToExamine,
      whyItMatters: s.whyItMatters,
      whereToFind: s.whereToFind,
      indicators: s.indicators,
      nextQuestions: s.nextQuestions,
      levelGuidance: s.levels[normalized],
      officialSources: s.officialSources,
    })),
  };
}
