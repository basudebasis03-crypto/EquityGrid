/**
 * Maps consumer/subsidiary brand names and common aliases to listed parent companies and tickers,
 * and classifies exact financial query intent so AI answers the precise question asked.
 */
const BRAND_PARENT_MAP = [
  {
    pattern: /\broyal\s*enfield\b/i,
    brandName: 'Royal Enfield',
    isBrandSubsidiary: true,
    parentName: 'Eicher Motors Limited',
    ticker: 'EICHERMOT',
    exchange: 'NSE',
    country: 'IN',
    currency: 'INR',
    bseCode: '505200',
    irUrl: 'https://www.eichermotors.com/investors',
    note: 'Royal Enfield is a motorcycle division/brand, not independently listed; its listed parent company is Eicher Motors Limited (NSE: EICHERMOT / BSE: 505200).',
  },
  {
    pattern: /\bjio\b|\breliance\s*retail\b|\breliance\b/i,
    brandName: 'Jio / Reliance',
    isBrandSubsidiary: true,
    parentName: 'Reliance Industries Limited',
    ticker: 'RELIANCE',
    exchange: 'NSE',
    country: 'IN',
    currency: 'INR',
    bseCode: '500325',
    irUrl: 'https://www.ril.com/investors/financial-reporting',
    note: 'Jio Platforms and Reliance Retail operate under listed parent Reliance Industries Limited (NSE: RELIANCE).',
  },
  {
    pattern: /\bjaguar\b|\bland\s*rover\b|\btata\s*motors\b|\btatamotors\b/i,
    brandName: 'Jaguar Land Rover / Tata Motors',
    isBrandSubsidiary: true,
    parentName: 'Tata Motors Limited',
    ticker: 'TATAMOTORS',
    exchange: 'NSE',
    country: 'IN',
    currency: 'INR',
    bseCode: '500570',
    irUrl: 'https://www.tatamotors.com/investors/',
    note: 'Jaguar Land Rover is a wholly owned subsidiary of listed parent Tata Motors Limited (NSE: TATAMOTORS).',
  },
  {
    pattern: /\binstagram\b|\bwhatsapp\b|\boculus\b|\bmeta\b|\bfacebook\b/i,
    brandName: 'Instagram / WhatsApp / Meta',
    isBrandSubsidiary: true,
    parentName: 'Meta Platforms, Inc.',
    ticker: 'META',
    exchange: 'NASDAQ',
    country: 'US',
    currency: 'USD',
    irUrl: 'https://investor.fb.com/',
    note: 'Instagram and WhatsApp operate under listed parent Meta Platforms, Inc. (NASDAQ: META).',
  },
  {
    pattern: /\byoutube\b|\bwaymo\b|\bdeepmind\b|\bgoogle\b|\balphabet\b|\bgoogl\b/i,
    brandName: 'Google / YouTube',
    isBrandSubsidiary: true,
    parentName: 'Alphabet Inc.',
    ticker: 'GOOGL',
    exchange: 'NASDAQ',
    country: 'US',
    currency: 'USD',
    irUrl: 'https://abc.xyz/investor/',
    note: 'Google and YouTube are operating segments of listed parent Alphabet Inc. (NASDAQ: GOOGL).',
  },
  {
    pattern: /\baws\b|\bwhole\s*foods\b|\bamazon\b|\bamzn\b/i,
    brandName: 'AWS / Amazon',
    isBrandSubsidiary: true,
    parentName: 'Amazon.com, Inc.',
    ticker: 'AMZN',
    exchange: 'NASDAQ',
    country: 'US',
    currency: 'USD',
    irUrl: 'https://ir.aboutamazon.com/',
    note: 'AWS is a cloud subsidiary of Amazon.com, Inc. (NASDAQ: AMZN).',
  },
  {
    pattern: /\bazure\b|\blinkedin\b|\bgithub\b|\bmicrosoft\b|\bmsft\b/i,
    brandName: 'Microsoft / Azure / LinkedIn',
    isBrandSubsidiary: true,
    parentName: 'Microsoft Corporation',
    ticker: 'MSFT',
    exchange: 'NASDAQ',
    country: 'US',
    currency: 'USD',
    irUrl: 'https://www.microsoft.com/en-us/investor',
    note: 'Azure, GitHub, and LinkedIn operate under Microsoft Corporation (NASDAQ: MSFT).',
  },
];

const DIRECT_ALIASES = [
  [/\beicher\s*motors\b|\beichermot\b/i, 'EICHERMOT'],
  [/\bsun\s*pharma\b|\bsunpharma\b/i, 'SUNPHARMA'],
  [/\bitc\b/i, 'ITC'],
  [/\bapple\b|\baapl\b|\biphone\b/i, 'AAPL'],
  [/\bnvidia\b|\bnvda\b|\bgeforce\b/i, 'NVDA'],
  [/\bsap\b/i, 'SAP'],
  [/\btcs\b|\btata\s*consultancy\b/i, 'TCS'],
  [/\bhdfc\b|\bhdfcbank\b/i, 'HDFCBANK'],
  [/\btesla\b|\btsla\b/i, 'TSLA'],
  [/\binfosys\b|\binfy\b/i, 'INFY'],
];

export function resolveEntityFromQuery(query = '', explicitTicker = '') {
  const text = String(query || '');
  const cleanExplicit = String(explicitTicker || '').trim().toUpperCase();

  for (const entry of BRAND_PARENT_MAP) {
    if (entry.pattern.test(text)) {
      const mentionsBrandDirectly = !new RegExp(`\\b${entry.ticker}\\b`, 'i').test(text) &&
        !new RegExp(entry.parentName.split(' ')[0], 'i').test(text);
      return {
        ticker: entry.ticker,
        matchedBrand: mentionsBrandDirectly ? entry.brandName : null,
        parentCompany: entry.parentName,
        exchange: entry.exchange,
        country: entry.country,
        currency: entry.currency,
        irUrl: entry.irUrl,
        resolutionNote: mentionsBrandDirectly ? entry.note : null,
      };
    }
  }

  for (const [rx, sym] of DIRECT_ALIASES) {
    if (rx.test(text)) {
      return {
        ticker: sym,
        matchedBrand: null,
        parentCompany: null,
        exchange: null,
        country: null,
        currency: null,
        irUrl: null,
        resolutionNote: null,
      };
    }
  }

  const dollarMatch = text.match(/\$([A-Za-z]{1,10})\b/);
  if (dollarMatch) {
    return { ticker: dollarMatch[1].toUpperCase(), matchedBrand: null, resolutionNote: null };
  }

  if (cleanExplicit && cleanExplicit !== 'MARKET') {
    return { ticker: cleanExplicit, matchedBrand: null, resolutionNote: null };
  }

  return { ticker: '', matchedBrand: null, resolutionNote: null };
}

export function detectQueryIntent(query = '') {
  const q = String(query || '').toLowerCase();

  const wantsForecast =
    /\b(predict|prediction|forecast|future\s*movement|ups\s*and\s*downs|up\s*or\s*down|outlook|scenario|next\s*\d+|months?\s*outlook|year\s*outlook)\b/i.test(
      q
    );
  const wantsPriceOrMarketValue =
    /\b(market\s*value|market\s*cap|market\s*capitalization|share\s*price|stock\s*price|current\s*price|trading\s*at|how\s*much\s*is)\b/i.test(
      q
    );
  const wantsCompare = /\b(compare|versus|\bvs\b|peer|competitor)\b/i.test(q);
  const wantsFilings = /\b(10-k|10-q|8-k|filing|annual\s*report|quarterly\s*results|disclosure)\b/i.test(q);
  const wantsAnalysis = /\b(analyze|analysis|deep\s*dive|fundamentals|financials|valuation|pe\s*ratio|balance\s*sheet|cash\s*flow)\b/i.test(
    q
  );

  if (wantsForecast && !wantsPriceOrMarketValue) return 'FORECAST_OUTLOOK';
  if (wantsPriceOrMarketValue && !wantsAnalysis) return 'PRICE_MARKET_CAP';
  if (wantsCompare) return 'COMPARE';
  if (wantsFilings) return 'FILINGS_CHECK';
  if (wantsAnalysis) return 'FULL_ANALYSIS';
  if (wantsForecast) return 'FORECAST_OUTLOOK';
  return 'GENERAL_MARKET';
}
