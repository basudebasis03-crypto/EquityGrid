import React, { useMemo, useRef, useState } from 'react';
import { BookmarkPlus, Check, Clock, Eye, EyeOff, MessageSquare } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CURRENCY_MAP,
  convertAmount,
  formatCurrencyValue,
  formatMarketCap,
} from '../../utils/currency.js';
import { AnimatedNumber } from '../common/AnimatedNumber.jsx';

const TIMEFRAMES = ['1D', '1W', '1M', '1Y'];

export const InteractiveStockChart = ({
  stocks = [],
  currency,
  selectedTicker,
  onSelectTicker,
  onOpenAiResearch,
  onAddToWatchlist,
  watchlistTickers = new Set(),
}) => {
  const [timeframe, setTimeframe] = useState('1M');
  const [showForecastCone, setShowForecastCone] = useState(true);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [watchlistMsg, setWatchlistMsg] = useState(null);
  const svgRef = useRef(null);

  const stock = useMemo(
    () => stocks.find((s) => s.ticker === selectedTicker) ?? stocks[0],
    [stocks, selectedTicker]
  );

  const currCfg = CURRENCY_MAP[currency] || CURRENCY_MAP.USD;
  const convert = (val) => convertAmount(Number(val) || 0, stock?.baseCurrency || 'USD', currency);
  const convertedPrice = stock?.price !== null && stock?.price !== undefined ? convert(stock.price) : null;

  const rawSeries = stock?.series?.[timeframe] || [];
  const series = useMemo(
    () =>
      rawSeries.map((pt) => ({
        ...pt,
        open: convert(pt.open),
        high: convert(pt.high),
        low: convert(pt.low),
        close: convert(pt.close),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stock, timeframe, currency]
  );

  const cone = useMemo(
    () =>
      showForecastCone && Array.isArray(stock?.forecastCone)
        ? stock.forecastCone.map((c) => ({
            ...c,
            median: convert(c.median),
            upper1SD: convert(c.upper1SD),
            lower1SD: convert(c.lower1SD),
            upper2SD: convert(c.upper2SD),
            lower2SD: convert(c.lower2SD),
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stock, showForecastCone, currency]
  );

  const totalSlots = Math.max(1, series.length + cone.length);
  const width = 800;
  const height = 310;
  const padLeft = 64;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minPrice, maxPrice } = useMemo(() => {
    const allPrices = [];
    for (const pt of series) {
      allPrices.push(pt.low, pt.high, pt.close);
    }
    if (showForecastCone) {
      for (const c of cone) {
        allPrices.push(c.lower2SD, c.upper2SD);
      }
    }
    if (allPrices.length === 0) return { minPrice: 0, maxPrice: 100 };
    const rawMin = Math.min(...allPrices);
    const rawMax = Math.max(...allPrices);
    const padding = (rawMax - rawMin || 10) * 0.08;
    return {
      minPrice: rawMin - padding,
      maxPrice: rawMax + padding,
    };
  }, [series, cone, showForecastCone]);

  const xForIndex = (idx) => {
    if (totalSlots <= 1) return padLeft;
    return padLeft + (idx / (totalSlots - 1)) * plotW;
  };

  const yForPrice = (price) => {
    const ratio = (price - minPrice) / (maxPrice - minPrice || 1);
    return padTop + plotH - ratio * plotH;
  };

  const linePath = useMemo(
    () =>
      series
        .map(
          (pt, i) =>
            `${i === 0 ? 'M' : 'L'} ${xForIndex(i).toFixed(1)} ${yForPrice(pt.close).toFixed(1)}`
        )
        .join(' '),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, totalSlots, minPrice, maxPrice]
  );

  const areaPath = useMemo(() => {
    if (series.length === 0) return '';
    const baseLineY = padTop + plotH;
    const firstX = xForIndex(0).toFixed(1);
    const lastX = xForIndex(series.length - 1).toFixed(1);
    return `${linePath} L ${lastX} ${baseLineY.toFixed(1)} L ${firstX} ${baseLineY.toFixed(1)} Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linePath, series.length, totalSlots]);

  const conePaths = useMemo(() => {
    if (!showForecastCone || cone.length === 0 || series.length === 0) return null;
    const anchorIdx = series.length - 1;
    const ax = xForIndex(anchorIdx);
    const ay = yForPrice(series[anchorIdx].close);

    const upper2 = [
      `${ax.toFixed(1)},${ay.toFixed(1)}`,
      ...cone.map(
        (c, i) => `${xForIndex(series.length + i).toFixed(1)},${yForPrice(c.upper2SD).toFixed(1)}`
      ),
    ];
    const lower2 = [
      ...cone
        .map(
          (c, i) => `${xForIndex(series.length + i).toFixed(1)},${yForPrice(c.lower2SD).toFixed(1)}`
        )
        .reverse(),
      `${ax.toFixed(1)},${ay.toFixed(1)}`,
    ];
    const upper1 = [
      `${ax.toFixed(1)},${ay.toFixed(1)}`,
      ...cone.map(
        (c, i) => `${xForIndex(series.length + i).toFixed(1)},${yForPrice(c.upper1SD).toFixed(1)}`
      ),
    ];
    const lower1 = [
      ...cone
        .map(
          (c, i) => `${xForIndex(series.length + i).toFixed(1)},${yForPrice(c.lower1SD).toFixed(1)}`
        )
        .reverse(),
      `${ax.toFixed(1)},${ay.toFixed(1)}`,
    ];
    const medianLine = [
      `M ${ax.toFixed(1)} ${ay.toFixed(1)}`,
      ...cone.map(
        (c, i) => `L ${xForIndex(series.length + i).toFixed(1)} ${yForPrice(c.median).toFixed(1)}`
      ),
    ].join(' ');

    return {
      poly2SD: `${upper2.join(' ')} ${lower2.join(' ')}`,
      poly1SD: `${upper1.join(' ')} ${lower1.join(' ')}`,
      medianLine,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showForecastCone, cone, series, minPrice, maxPrice, totalSlots]);

  const handlePointerMove = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (relX < padLeft || relX > width - padRight) {
      setHoverIdx(null);
      return;
    }
    const rawIdx = Math.round(((relX - padLeft) / plotW) * (totalSlots - 1));
    setHoverIdx(Math.max(0, Math.min(totalSlots - 1, rawIdx)));
  };

  const activeHist = hoverIdx !== null && hoverIdx < series.length ? series[hoverIdx] : null;
  const activeCone =
    hoverIdx !== null && hoverIdx >= series.length ? cone[hoverIdx - series.length] : null;

  const yTicks = [0, 0.33, 0.66, 1].map((t) => minPrice + (maxPrice - minPrice) * t);

  const xLabelIndices = useMemo(() => {
    if (series.length === 0) return [];
    const idxs = [0, Math.floor(series.length * 0.5), series.length - 1];
    if (showForecastCone && cone.length > 0) idxs.push(totalSlots - 1);
    return Array.from(new Set(idxs));
  }, [series.length, showForecastCone, cone.length, totalSlots]);

  if (!stock) {
    return (
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 text-xs text-[#475569] dark:text-[#94A3B8]">
        No stock data available yet. Search for a ticker or check API connectivity.
      </div>
    );
  }

  const isSavedInWatchlist = watchlistTickers.has(stock.ticker);

  const handleWatchlistAction = async () => {
    if (!onAddToWatchlist) return;
    try {
      await onAddToWatchlist(stock);
      setWatchlistMsg(`Saved ${stock.ticker} to watchlist`);
      setTimeout(() => setWatchlistMsg(null), 2500);
    } catch (err) {
      setWatchlistMsg(err.message);
      setTimeout(() => setWatchlistMsg(null), 3000);
    }
  };

  return (
    <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
      {/* Stock Selector Pills + Watchlist + Ask AI */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {stocks.map((item) => {
            const active = item.ticker === stock.ticker;
            return (
              <button
                key={item.ticker}
                type="button"
                onClick={() => {
                  onSelectTicker(item.ticker);
                  setHoverIdx(null);
                }}
                className={`btn-bubble px-3.5 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.ticker}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onAddToWatchlist && (
            <button
              type="button"
              onClick={handleWatchlistAction}
              className={`btn-bubble px-3.5 py-1.5 border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isSavedInWatchlist
                  ? 'btn-bubble-active'
                  : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
              }`}
            >
              {isSavedInWatchlist ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              <span>{isSavedInWatchlist ? 'In Watchlist' : 'Watchlist'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAiResearch(stock.ticker)}
            className="btn-bubble btn-bubble-cyan px-4 py-1.5 border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask AI About {stock.ticker}</span>
          </button>
        </div>
      </div>

      {watchlistMsg && (
        <div className="text-[11px] text-[#0284C7] dark:text-[#38BDF8] bg-[#0284C7]/10 dark:bg-[#38BDF8]/12 border border-[#0284C7]/30 dark:border-[#38BDF8]/30 rounded-xl px-3 py-1.5">
          {watchlistMsg}
        </div>
      )}

      {/* Stock Title, Pixel Price & Attribution */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#CBD5E1] dark:border-[#1E2E4D] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <span>
              {stock.exchange} · {stock.sector} · Displayed in {currency}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] font-pixel text-[9px] text-[#0284C7] dark:text-[#38BDF8]">
              <Clock className="w-2.5 h-2.5" />
              {stock.freshnessStatus || 'HISTORICAL'} · {stock.dataProvider || 'SEED_REFERENCE'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            {stock.name}
          </h2>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {convertedPrice !== null ? (
              <span className="font-pixel text-2xl sm:text-3xl text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                <AnimatedNumber
                  value={convertedPrice}
                  prefix={currCfg.symbol}
                  decimals={currCfg.decimals}
                  durationMs={360}
                />
              </span>
            ) : (
              <span className="font-pixel text-lg text-[#475569] dark:text-[#94A3B8]">
                Quote requires licensed provider
              </span>
            )}
            {typeof stock.changePct === 'number' && (
              <span
                className={`font-pixel text-[11px] px-2.5 py-1 rounded-full border ${
                  (stock.change ?? 0) >= 0
                    ? 'bg-[#0284C7]/10 dark:bg-[#38BDF8]/15 border-[#0284C7]/35 dark:border-[#38BDF8]/40 text-[#0284C7] dark:text-[#38BDF8]'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {(stock.change ?? 0) >= 0 ? '▲ +' : '▼ '}
                {stock.changePct.toFixed(2)}%
              </span>
            )}
          </div>
          {stock.timestamp && (
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-1">
              Data timestamp: {new Date(stock.timestamp).toLocaleString()} · Native currency: {stock.baseCurrency}
            </p>
          )}
        </div>

        {/* Timeframe + AI Forecast Cone Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full p-1">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`btn-bubble px-3 py-1 font-pixel text-[10px] border whitespace-nowrap cursor-pointer ${
                  timeframe === tf
                    ? 'btn-bubble-active'
                    : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowForecastCone((v) => !v)}
            className={`btn-bubble px-3.5 py-1.5 text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              showForecastCone
                ? 'btn-bubble-active'
                : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {showForecastCone ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>AI Forecast Cone</span>
          </button>
        </div>
      </div>

      {/* Interactive Chart Canvas */}
      {series.length > 0 ? (
        <div className="relative bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl overflow-hidden">
          {(activeHist || activeCone) && hoverIdx !== null && (
            <div
              className="pointer-events-none absolute top-3 z-10 bg-[#FFFFFF]/95 dark:bg-[#0B1221]/95 border border-[#0284C7]/50 dark:border-[#38BDF8]/60 rounded-xl px-3 py-2 shadow-lg text-xs"
              style={{
                left: `${Math.min(72, Math.max(8, (xForIndex(hoverIdx) / width) * 100))}%`,
              }}
            >
              {activeHist ? (
                <div className="flex flex-col gap-0.5 tabular-nums">
                  <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{activeHist.label}</span>
                  <span className="font-pixel text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                    {formatCurrencyValue(activeHist.close, currency)}
                  </span>
                </div>
              ) : (
                activeCone && (
                  <div className="flex flex-col gap-0.5 tabular-nums">
                    <span className="text-[11px] text-[#0284C7] dark:text-[#38BDF8]">
                      Scenario {activeCone.label}
                    </span>
                    <span className="font-pixel text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                      {formatCurrencyValue(activeCone.median, currency)}
                    </span>
                    <span className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      1SD Band: {formatCurrencyValue(activeCone.lower1SD, currency, { decimals: 0 })}–
                      {formatCurrencyValue(activeCone.upper1SD, currency, { decimals: 0 })}
                    </span>
                  </div>
                )
              )}
            </div>
          )}

          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto block select-none touch-none cursor-crosshair"
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoverIdx(null)}
            role="img"
            aria-label={`Price chart for ${stock.ticker} in ${currency}`}
          >
            <defs>
              <linearGradient id={`areaGrad-${stock.ticker}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--eg-accent)', stopOpacity: 0.2 }} />
                <stop offset="100%" style={{ stopColor: 'var(--eg-accent)', stopOpacity: 0.01 }} />
              </linearGradient>
            </defs>

            {yTicks.map((tick, i) => {
              const y = yForPrice(tick);
              return (
                <g key={i}>
                  <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--eg-chart-grid)" strokeWidth="1" />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--eg-muted)"
                    fontSize="10"
                    fontFamily="Inter, sans-serif"
                  >
                    {formatCurrencyValue(tick, currency, { decimals: 0 })}
                  </text>
                </g>
              );
            })}

            {xLabelIndices.map((idx) => {
              const x = xForIndex(idx);
              const label =
                idx < series.length ? series[idx].label : cone[idx - series.length]?.label ?? '';
              return (
                <g key={idx}>
                  <line x1={x} y1={padTop} x2={x} y2={padTop + plotH} stroke="var(--eg-chart-grid)" strokeWidth="1" />
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    fill="var(--eg-muted)"
                    fontSize="10"
                    fontFamily="Inter, sans-serif"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            <AnimatePresence>
              {conePaths && series.length > 0 && (
                <motion.g
                  key={`cone-${stock.ticker}-${timeframe}-${currency}`}
                  initial={{ opacity: 0, scaleX: 0.78 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0, scaleX: 0.78 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transformOrigin: `${xForIndex(series.length - 1)}px ${yForPrice(series[series.length - 1].close)}px`,
                  }}
                >
                  <polygon points={conePaths.poly2SD} fill="var(--eg-accent)" fillOpacity="0.08" />
                  <polygon points={conePaths.poly1SD} fill="var(--eg-accent)" fillOpacity="0.16" />
                  <path
                    d={conePaths.medianLine}
                    fill="none"
                    stroke="var(--eg-accent)"
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                  />
                </motion.g>
              )}
            </AnimatePresence>

            <g key={`hist-${stock.ticker}-${timeframe}-${currency}`}>
              <path d={areaPath} fill={`url(#areaGrad-${stock.ticker})`} className="eg-area-fade" />
              <path
                d={linePath}
                pathLength={1}
                fill="none"
                stroke="var(--eg-text)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                className="eg-line-draw"
              />
            </g>

            {series.length > 0 && (
              <g>
                <circle
                  cx={xForIndex(series.length - 1)}
                  cy={yForPrice(series[series.length - 1].close)}
                  r="5"
                  fill="none"
                  stroke="var(--eg-accent)"
                  strokeWidth="1.3"
                  className="eg-radar-ring"
                />
                <circle
                  cx={xForIndex(series.length - 1)}
                  cy={yForPrice(series[series.length - 1].close)}
                  r="4"
                  fill="var(--eg-accent)"
                  stroke="var(--eg-surface)"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {hoverIdx !== null && (
              <line
                x1={xForIndex(hoverIdx)}
                y1={padTop}
                x2={xForIndex(hoverIdx)}
                y2={padTop + plotH}
                stroke="var(--eg-accent)"
                strokeOpacity="0.65"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}
          </svg>
        </div>
      ) : (
        <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 text-xs text-[#475569] dark:text-[#94A3B8]">
          Historical OHLCV chart series is not loaded for {stock.ticker}. Configure a licensed market quote provider or view official SEC/exchange filings below.
        </div>
      )}

      {showForecastCone && cone.length > 0 && (
        <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
          Forecast Cone Methodology: Illustrative 1SD/2SD statistical volatility envelope anchored to the latest series close ({stock.freshnessStatus}). Not a price target or guarantee.
        </p>
      )}

      {/* Compact Key Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Company Value', value: formatMarketCap(stock.marketCapUsdBillions, currency) },
          { label: 'Price / Earnings', value: stock.peRatio ? `${stock.peRatio}x` : 'Unavailable' },
          { label: 'Return on Equity', value: stock.roe || 'Unavailable' },
          { label: 'Debt Level', value: stock.debtToEquity || 'Unavailable' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5"
          >
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">{metric.label}</div>
            <div className="font-pixel text-sm text-[#0F172A] dark:text-[#F1F5F9] mt-1">
              {metric.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
