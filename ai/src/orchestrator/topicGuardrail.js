import { z } from 'zod';

const STOCK_MARKET_KEYWORDS =
  /\b(stock|stocks|share|shares|equity|equities|market|markets|market\s*value|market\s*cap|enterprise\s*value|intrinsic\s*value|nifty|sensex|s&p|sp500|nasdaq|dow|russell|banknifty|nyse|nse|bse|etf|index|indices|sector|bull|bear|bullish|bearish|rally|crash|correction|downturn|upside|downside|ups and downs|up or down|prediction|predict|forecast|outlook|trend|volatility|beta|earnings|revenue|margin|margins|profit|ebitda|cash flow|free cash|operating cash|balance sheet|income statement|valuation|p\/e|pe ratio|p\/b|eps|roe|roce|debt|dividend|buyback|ipo|split|filing|10-k|10-q|8-k|20-f|annual report|quarterly|sec|edgar|sebi|rbi|fed|federal reserve|interest rate|inflation|cpi|gdp|bond yield|treasury|macro|watchlist|portfolio|fundamental|technical|candlestick|chart|ticker|invest|investing|investment|trading|recession|economy|economic|backtest)\b/i;

const KNOWN_MARKET_ENTITIES =
  /\b(aapl|nvda|msft|googl|goog|amzn|meta|tsla|sap|tcs|reliance|hdfcbank|infy|wipro|icicibank|sbin|tatamotors|eichermot|eicher\s*motors|royal\s*enfield|sunpharma|sun\s*pharma|adani|itc|titan|apple|nvidia|microsoft|amazon|tesla|alphabet|google|infosys|hdfc|icici|reliance|broadcom|amd|intel|jpmorgan|berkshire)\b/i;

const CLEARLY_OFF_TOPIC_PATTERNS =
  /\b(recipe|recipes|cook|cooking|bake|baking|pizza|pasta|biryani|cake|movie|movies|film|netflix|song|songs|lyrics|music|cricket|ipl|football|soccer|nba|weather|rain|temperature|joke|jokes|poem|poetry|story|novel|homework|algebra|calculus|chemistry|biology|dating|love advice|horoscope|astrology|video game|minecraft|valorant|fortnite|gta|anime|manga|css|flexbox|html|sql query|python script|debug my react|birthday|vacation|travel itinerary|workout|diet|fitness)\b/i;

export const STOCK_SCOPE_REFUSAL_MESSAGE =
  'EquityGrid AI is strictly dedicated to stock market research, listed companies, equity indices, financial filings, macro catalysts, and future upside/downside market debates. Please ask about a company, ticker (e.g., AAPL, NVDA, RELIANCE, TCS, SAP, MSFT), sector, or future market ups and downs.';

const GuardrailSchema = z.object({
  isStockMarketRelated: z.boolean(),
  reason: z.string().default(''),
});

/**
 * Enforces strict stock-market / equity-research domain focus before launching multi-agent workflows.
 */
export async function evaluateStockMarketTopic({
  query = '',
  ticker = '',
  hasImage = false,
  llmProvider = null,
}) {
  if (hasImage) {
    return { isStockMarketRelated: true, method: 'image' };
  }

  const trimmed = String(query || '').trim();
  const hasMarketSignals =
    STOCK_MARKET_KEYWORDS.test(trimmed) ||
    KNOWN_MARKET_ENTITIES.test(trimmed) ||
    /\$[A-Z]{1,6}\b/.test(trimmed);

  if (hasMarketSignals) {
    return { isStockMarketRelated: true, method: 'keyword' };
  }

  // Reject unambiguous off-topic questions immediately without spending tokens
  if (CLEARLY_OFF_TOPIC_PATTERNS.test(trimmed)) {
    return {
      isStockMarketRelated: false,
      method: 'keyword-refusal',
      refusalMessage: STOCK_SCOPE_REFUSAL_MESSAGE,
    };
  }

  // If caller explicitly passed a ticker (e.g. clicking a stock card), treat as on-topic unless off-topic matched above
  if (ticker && String(ticker).trim().length > 0 && trimmed.length < 40) {
    return { isStockMarketRelated: true, method: 'explicit-ticker' };
  }

  // Ambiguous query: verify cleanly with lightweight classifier if LLM is configured
  if (llmProvider?.isConfigured?.()) {
    try {
      const check = await llmProvider.generateStructured({
        systemInstruction:
          'You classify whether a user question is about the stock market, listed companies, stock prices/ups-and-downs, corporate filings, sectors, investing, or macroeconomic forces affecting equity markets. Output strict JSON: {"isStockMarketRelated": true|false, "reason": "short phrase"}.',
        prompt: `User message: "${trimmed}"`,
        schema: GuardrailSchema,
        maxOutputTokens: 120,
        temperature: 0,
      });

      if (!check.data.isStockMarketRelated) {
        return {
          isStockMarketRelated: false,
          method: 'llm-classifier',
          refusalMessage: STOCK_SCOPE_REFUSAL_MESSAGE,
        };
      }
      return { isStockMarketRelated: true, method: 'llm-classifier' };
    } catch {
      // If classifier fails (e.g. rate limit), only allow if ticker context exists
    }
  }

  if (ticker && String(ticker).trim().length > 0) {
    return { isStockMarketRelated: true, method: 'ticker-fallback' };
  }

  return {
    isStockMarketRelated: false,
    method: 'default-guardrail',
    refusalMessage: STOCK_SCOPE_REFUSAL_MESSAGE,
  };
}

/**
 * Strips bulky historical candlestick arrays so LLM agents stay crisp, accurate, and within token budgets.
 */
export function compactCompanySnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;

  const series1Y = Array.isArray(snapshot.series?.['1Y']) ? snapshot.series['1Y'] : [];
  let oneYearTrendPct = null;
  if (series1Y.length >= 2 && series1Y[0]?.close > 0) {
    const first = series1Y[0].close;
    const last = series1Y[series1Y.length - 1].close;
    oneYearTrendPct = Number((((last - first) / first) * 100).toFixed(2));
  }

  return {
    ticker: snapshot.ticker,
    name: snapshot.name,
    exchange: snapshot.exchange,
    country: snapshot.country,
    sector: snapshot.sector,
    baseCurrency: snapshot.baseCurrency,
    price: snapshot.price,
    change: snapshot.change,
    changePct: snapshot.changePct,
    oneYearTrendPct,
    marketCapUsdBillions: snapshot.marketCapUsdBillions,
    peRatio: snapshot.peRatio,
    roe: snapshot.roe,
    debtToEquity: snapshot.debtToEquity,
    beta: snapshot.beta,
    revenueBillions: snapshot.revenueBillions,
    netMarginPct: snapshot.netMarginPct,
    operatingCashFlowBillions: snapshot.operatingCashFlowBillions,
    dataProvider: snapshot.dataProvider,
    freshnessStatus: snapshot.freshnessStatus,
    timestamp: snapshot.timestamp,
    summary: snapshot.summary,
  };
}
