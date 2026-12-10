export const CURRENCY_OPTIONS = [
  { code: 'USD', symbol: '$', label: 'USD $', usdRate: 1, decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'EUR €', usdRate: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'GBP £', usdRate: 0.79, decimals: 2 },
  { code: 'JPY', symbol: '¥', label: 'JPY ¥', usdRate: 152.4, decimals: 0 },
  { code: 'INR', symbol: '₹', label: 'INR ₹', usdRate: 84.5, decimals: 2 },
];

export const CURRENCY_MAP = {
  USD: CURRENCY_OPTIONS[0],
  EUR: CURRENCY_OPTIONS[1],
  GBP: CURRENCY_OPTIONS[2],
  JPY: CURRENCY_OPTIONS[3],
  INR: CURRENCY_OPTIONS[4],
};

export function convertAmount(amount, fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) return amount;
  const fromRate = CURRENCY_MAP[fromCurrency]?.usdRate ?? 1;
  const toRate = CURRENCY_MAP[toCurrency]?.usdRate ?? 1;
  return (amount / fromRate) * toRate;
}

export function formatCurrencyValue(amount, currency, options = {}) {
  const cfg = CURRENCY_MAP[currency] || CURRENCY_MAP.USD;
  const decimals = options.decimals ?? cfg.decimals;
  const abs = Math.abs(Number(amount) || 0);
  const sign = amount < 0 ? '-' : '';

  if (options.compact) {
    if (abs >= 1e12) return `${sign}${cfg.symbol}${(abs / 1e12).toFixed(2)}T`;
    if (abs >= 1e9) return `${sign}${cfg.symbol}${(abs / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${sign}${cfg.symbol}${(abs / 1e6).toFixed(1)}M`;
  }

  return `${sign}${cfg.symbol}${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatMarketCap(usdBillions, currency) {
  if (usdBillions === null || usdBillions === undefined) return 'Unavailable';
  const convertedBillions = convertAmount(usdBillions, 'USD', currency);
  const cfg = CURRENCY_MAP[currency] || CURRENCY_MAP.USD;
  if (convertedBillions >= 1000) {
    return `${cfg.symbol}${(convertedBillions / 1000).toFixed(2)}T`;
  }
  return `${cfg.symbol}${convertedBillions.toFixed(0)}B`;
}
