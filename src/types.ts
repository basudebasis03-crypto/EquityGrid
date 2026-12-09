export type NavSection = 'home' | 'news' | 'research' | 'chat' | 'about';

export type Timeframe = '1D' | '1W' | '1M' | '1Y';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'INR';

export type VerificationStatus =
  | 'VERIFIED FILING'
  | 'EXCHANGE DATA'
  | 'FLAGGED: RUMOUR / HYPE';

export interface MarketIndex {
  id: string;
  symbol: string;
  name: string;
  region: 'GLOBAL' | 'US' | 'EU' | 'IN';
  baseCurrency: CurrencyCode;
  value: number;
  change: number;
  changePct: number;
  sparkline: number[];
}

export interface PricePoint {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ForecastConePoint {
  label: string;
  median: number;
  upper1SD: number;
  lower1SD: number;
  upper2SD: number;
  lower2SD: number;
}

export interface StockProfile {
  ticker: string;
  name: string;
  exchange: 'NASDAQ' | 'XETRA' | 'NSE';
  baseCurrency: CurrencyCode;
  sector: string;
  price: number;
  change: number;
  changePct: number;
  marketCapUsdBillions: number;
  peRatio: number;
  roe: string;
  debtToEquity: string;
  beta: number;
  summary: string;
  series: Record<Timeframe, PricePoint[]>;
  forecastCone: ForecastConePoint[];
}

export interface VerifiedFiling {
  id: string;
  citationIndex: number;
  ticker: string;
  docName: string;
  sourceType: 'Quarterly Filing' | 'Exchange Circular' | 'Earnings Call' | 'Regulatory Filing';
  date: string;
  passage: string;
  highlightedPhrase: string;
}

export interface NewsItem {
  id: string;
  ticker: string;
  sector: string;
  headline: string;
  summary: string;
  source: string;
  timestamp: string;
  status: VerificationStatus;
  manipulationReason?: string;
  filingId?: string;
}

export interface AgentDebate {
  bullAnalyst: string;
  bearAnalyst: string;
  riskMacroAuditor: string;
  judgeThesis: string;
}

export interface DirectionalForecast {
  probability: number;
  direction: 'OUTPERFORM' | 'NEUTRAL' | 'UNDERPERFORM';
  benchmark: string;
  horizon: string;
  summary: string;
}

export interface ChatImageAttachment {
  dataUrl: string;
  mimeType: string;
  name: string;
}

export interface ResearchAnalysis {
  id: string;
  query: string;
  ticker: string;
  headline: string;
  timestamp: string;
  forecast: DirectionalForecast;
  debate: AgentDebate;
  finalAnswer: string;
  citedFilings: VerifiedFiling[];
  rejectedClaims: string[];
  isLiveGemini?: boolean;
  attachedImage?: ChatImageAttachment;
}

export type ChatHistoryCategory =
  | 'Stock Outlooks'
  | 'Risk & Sector Checks'
  | 'Filing Checks';

export interface ChatSession {
  id: string;
  title: string;
  category: ChatHistoryCategory;
  ticker: string;
  updatedAt: string;
  analyses: ResearchAnalysis[];
  isPreloaded?: boolean;
}

export interface PaperHolding {
  ticker: string;
  name: string;
  sector: string;
  shares: number;
  avgCostUsd: number;
}

export interface AuthUser {
  email: string;
  fullName: string;
  initials: string;
  verifiedViaOtp?: boolean;
}

