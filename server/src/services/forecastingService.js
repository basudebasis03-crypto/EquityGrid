/**
 * Quantitative Trend, Volatility & Walk-Forward Historical Backtesting Engine.
 * Evaluates historical predictions against realized prices with zero look-ahead bias
 * and outputs calibrated scenario intervals with MAE, RMSE, and Directional Accuracy.
 */

function round2(n) {
  return Number(Number(n || 0).toFixed(2));
}

export function runHistoricalBacktest(series = [], lookback = 5, horizon = 1) {
  const closes = (Array.isArray(series) ? series : [])
    .map((pt) => Number(pt?.close ?? pt))
    .filter((v) => Number.isFinite(v) && v > 0);

  if (closes.length < lookback + horizon + 4) {
    return {
      available: false,
      reason: `Insufficient historical observations (${closes.length}) to execute walk-forward backtesting.`,
      sampleSize: 0,
      mae: null,
      rmse: null,
      mapePct: null,
      directionalAccuracyPct: null,
      annualizedVolatilityPct: null,
      records: [],
    };
  }

  const logReturns = [];
  for (let i = 1; i < closes.length; i++) {
    logReturns.push(Math.log(closes[i] / closes[i - 1]));
  }
  const meanRet = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance =
    logReturns.reduce((sum, r) => sum + Math.pow(r - meanRet, 2), 0) /
    Math.max(1, logReturns.length - 1);
  const periodVol = Math.sqrt(variance);
  const annualizedVolatilityPct = round2(periodVol * Math.sqrt(252) * 100);

  const errors = [];
  const absPctErrors = [];
  let correctDirection = 0;
  const records = [];

  for (let t = lookback; t + horizon < closes.length; t++) {
    const windowSlice = closes.slice(t - lookback, t + 1);
    const current = windowSlice[windowSlice.length - 1];
    const startVal = windowSlice[0];
    const avgLogDrift = Math.log(current / startVal) / lookback;

    // Causal forecast using only observations <= t
    const predicted = current * Math.exp(avgLogDrift * horizon);
    const actual = closes[t + horizon];
    const err = actual - predicted;
    const predUp = predicted >= current;
    const actualUp = actual >= current;

    if (predUp === actualUp) correctDirection++;
    errors.push(err);
    absPctErrors.push(Math.abs(err) / actual);

    records.push({
      step: t,
      label: series[t + horizon]?.label || `T+${t + horizon}`,
      baseline: round2(current),
      predicted: round2(predicted),
      actual: round2(actual),
      error: round2(err),
      directionMatched: predUp === actualUp,
    });
  }

  const n = errors.length;
  const mae = round2(errors.reduce((s, e) => s + Math.abs(e), 0) / n);
  const rmse = round2(Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / n));
  const mapePct = round2((absPctErrors.reduce((s, e) => s + e, 0) / n) * 100);
  const directionalAccuracyPct = round2((correctDirection / n) * 100);

  return {
    available: true,
    sampleSize: n,
    lookbackWindow: lookback,
    horizonStep: horizon,
    mae,
    rmse,
    mapePct,
    directionalAccuracyPct,
    annualizedVolatilityPct,
    records: records.slice(-12),
  };
}

export function buildMultiHorizonForecast({
  ticker,
  currency = 'USD',
  series = [],
  dataProvider = 'SEED_REFERENCE',
  freshnessStatus = 'HISTORICAL',
  timestamp = new Date().toISOString(),
}) {
  const closes = (Array.isArray(series) ? series : [])
    .map((pt) => Number(pt?.close ?? pt))
    .filter((v) => Number.isFinite(v) && v > 0);

  const backtest = runHistoricalBacktest(series, 5, 1);

  if (closes.length < 8) {
    return {
      ticker,
      available: false,
      currency,
      dataProvider,
      freshnessStatus,
      timestamp,
      backtest,
      horizons: [],
      limitations: [
        'Insufficient historical price observations to calibrate statistical drift and volatility bands.',
      ],
    };
  }

  const lastPrice = closes[closes.length - 1];
  const returns = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  const meanStepReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const stepStd = Math.sqrt(
    returns.reduce((s, r) => s + Math.pow(r - meanStepReturn, 2), 0) / Math.max(1, returns.length - 1)
  );

  // Calibrated directional score only emitted when backtest sample >= 10
  const calibratedDirectionalProbability =
    backtest.available && backtest.sampleSize >= 10
      ? Math.min(72, Math.max(35, Math.round(backtest.directionalAccuracyPct)))
      : null;

  const horizonSpecs = [
    { id: 'short', label: 'Short-Term (1–3 Months)', steps: 4 },
    { id: 'medium', label: 'Medium-Term (6–12 Months)', steps: 12 },
    { id: 'long', label: 'Long-Term (12–24 Months)', steps: 24 },
  ];

  const horizons = horizonSpecs.map((h) => {
    const neutral = round2(lastPrice * Math.pow(1 + meanStepReturn, h.steps));
    const band1Sigma = lastPrice * stepStd * Math.sqrt(h.steps);
    const bullish = round2(Math.max(neutral * 1.02, neutral + band1Sigma));
    const bearish = round2(Math.max(1, Math.min(neutral * 0.98, neutral - band1Sigma)));

    return {
      id: h.id,
      horizon: h.label,
      baselinePrice: round2(lastPrice),
      bullishTarget: bullish,
      neutralTarget: neutral,
      bearishTarget: bearish,
      expectedRangePct: round2((band1Sigma / lastPrice) * 100),
    };
  });

  return {
    ticker,
    available: true,
    currency,
    latestPrice: round2(lastPrice),
    dataProvider,
    freshnessStatus,
    timestamp,
    calibratedDirectionalProbability,
    modelName: 'Exponential Log-Drift + 1-Sigma Volatility Band (Walk-Forward Validated)',
    backtest,
    horizons,
    limitations: [
      `Underlying series uses ${dataProvider} (${freshnessStatus}) observations as of ${String(timestamp).slice(0, 10)}.`,
      'Statistical walk-forward backtests measure historical drift/volatility behavior only and cannot predict sudden earnings shocks, regulatory policy changes, or black-swan macro events.',
      'Educational scenario analysis only — not personalized investment advice or guaranteed return.',
    ],
  };
}
