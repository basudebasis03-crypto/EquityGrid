import React, { useEffect, useMemo, useState } from 'react';
import { Camera, PieChart as PieIcon, RotateCcw, ShieldAlert, TrendingDown } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CURRENCY_MAP, convertAmount, formatCurrencyValue } from '../../utils/currency.js';
import { watchlistApi } from '../../services/endpoints.js';
import { AnimatedNumber } from '../common/AnimatedNumber.jsx';

const INITIAL_CASH_USD = 14000;
const INITIAL_HOLDINGS = [
  { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Consumer Tech', shares: 25, avgCostUsd: 229.5 },
  { ticker: 'SAP', name: 'SAP SE', sector: 'Enterprise Software', shares: 18, avgCostUsd: 242.0 },
  { ticker: 'TCS', name: 'Tata Consultancy Services', sector: 'IT Services', shares: 65, avgCostUsd: 48.2 },
];

const STORAGE_KEY = 'equitygrid_paper_portfolio_v2';
const SECTOR_CAP_PCT = 40;
const MAX_LOSS_LIMIT_PCT = 12;
const ALLOC_COLORS = ['#0284c7', '#38bdf8', '#64748b', '#94a3b8', '#0ea5e9'];

export const PaperPortfolioPanel = ({ stocks = [], currency, selectedTicker, onSelectTicker }) => {
  const [cashUsd, setCashUsd] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.cashUsd === 'number') return parsed.cashUsd;
      }
    } catch {
      // ignore
    }
    return INITIAL_CASH_USD;
  });

  const [holdings, setHoldings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.holdings)) return parsed.holdings;
      }
    } catch {
      // ignore
    }
    return INITIAL_HOLDINGS;
  });

  const [stressTestActive, setStressTestActive] = useState(false);
  const [isScanningStress, setIsScanningStress] = useState(false);
  const [showAllocation, setShowAllocation] = useState(false);
  const [tradeNotice, setTradeNotice] = useState(null);
  const [snapshots, setSnapshots] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cashUsd, holdings }));
    } catch {
      // ignore
    }
  }, [cashUsd, holdings]);

  useEffect(() => {
    watchlistApi
      .getPortfolio()
      .then((data) => {
        if (Array.isArray(data?.snapshots)) setSnapshots(data.snapshots);
      })
      .catch(() => {});
  }, []);

  const activeStock = useMemo(
    () => stocks.find((s) => s.ticker === selectedTicker) ?? stocks[0],
    [stocks, selectedTicker]
  );

  const stockMap = useMemo(() => {
    const map = new Map();
    for (const s of stocks) map.set(s.ticker, s);
    return map;
  }, [stocks]);

  const currCfg = CURRENCY_MAP[currency] || CURRENCY_MAP.USD;

  const metrics = useMemo(() => {
    const shockFactor = stressTestActive ? -0.15 : 0;
    let investedUsd = 0;
    const sectorTotalsUsd = {};

    const rows = holdings.map((h) => {
      const live = stockMap.get(h.ticker);
      const liveUsd = live?.price ? convertAmount(live.price, live.baseCurrency || 'USD', 'USD') : h.avgCostUsd;
      const beta = live?.beta ?? 1;
      const effectiveUsd = stressTestActive ? liveUsd * (1 + shockFactor * beta) : liveUsd;
      const valueUsd = effectiveUsd * h.shares;
      investedUsd += valueUsd;
      sectorTotalsUsd[h.sector] = (sectorTotalsUsd[h.sector] ?? 0) + valueUsd;
      return { ...h, valueUsd };
    });

    const totalUsd = cashUsd + investedUsd;
    const baselineUsd =
      cashUsd +
      holdings.reduce((acc, h) => {
        const live = stockMap.get(h.ticker);
        const liveUsd = live?.price ? convertAmount(live.price, live.baseCurrency || 'USD', 'USD') : h.avgCostUsd;
        return acc + liveUsd * h.shares;
      }, 0);

    const dropPct =
      baselineUsd > 0 ? Math.max(0, ((baselineUsd - totalUsd) / baselineUsd) * 100) : 0;

    const topSector = Object.entries(sectorTotalsUsd)
      .map(([sector, val]) => ({
        sector,
        pct: totalUsd > 0 ? (val / totalUsd) * 100 : 0,
      }))
      .sort((a, b) => b.pct - a.pct)[0] ?? { sector: 'Cash', pct: 0 };

    const allocationData = [
      ...Object.entries(sectorTotalsUsd).map(([name, val]) => ({
        name,
        value: Math.round(val),
      })),
      { name: 'Cash', value: Math.round(cashUsd) },
    ];

    return {
      rows: rows.map((r) => ({
        ...r,
        weightPct: totalUsd > 0 ? (r.valueUsd / totalUsd) * 100 : 0,
      })),
      totalUsd,
      totalConverted: convertAmount(totalUsd, 'USD', currency),
      cashConverted: convertAmount(cashUsd, 'USD', currency),
      dropPct,
      topSector,
      dropBreach: dropPct > MAX_LOSS_LIMIT_PCT,
      sectorBreach: topSector.pct > SECTOR_CAP_PCT,
      allocationData,
    };
  }, [holdings, cashUsd, stockMap, stressTestActive, currency]);

  const handleRunStressTest = () => {
    setIsScanningStress(true);
    window.setTimeout(() => setStressTestActive((v) => !v), 180);
    window.setTimeout(() => setIsScanningStress(false), 430);
  };

  const activeStockPriceUsd = activeStock?.price
    ? convertAmount(activeStock.price, activeStock.baseCurrency || 'USD', 'USD')
    : 100;
  const activeStockPriceDisplay = convertAmount(activeStockPriceUsd, 'USD', currency);

  const executePaperTrade = (side) => {
    if (!activeStock) return;
    const qty = 5;
    const costUsd = activeStockPriceUsd * qty;
    const existing = holdings.find((h) => h.ticker === activeStock.ticker);

    if (side === 'BUY') {
      if (costUsd > cashUsd) {
        setTradeNotice('Not enough virtual cash for 5 shares.');
        return;
      }
      setCashUsd((c) => c - costUsd);
      if (existing) {
        setHoldings((prev) =>
          prev.map((h) =>
            h.ticker === activeStock.ticker ? { ...h, shares: h.shares + qty } : h
          )
        );
      } else {
        setHoldings((prev) => [
          ...prev,
          {
            ticker: activeStock.ticker,
            name: activeStock.name,
            sector: activeStock.sector,
            shares: qty,
            avgCostUsd: activeStockPriceUsd,
          },
        ]);
      }
      setTradeNotice(`Bought +5 ${activeStock.ticker} (Paper)`);
    } else {
      if (!existing || existing.shares < qty) {
        setTradeNotice(`Need at least 5 shares of ${activeStock.ticker} to sell.`);
        return;
      }
      setCashUsd((c) => c + costUsd);
      if (existing.shares === qty) {
        setHoldings((prev) => prev.filter((h) => h.ticker !== activeStock.ticker));
      } else {
        setHoldings((prev) =>
          prev.map((h) =>
            h.ticker === activeStock.ticker ? { ...h, shares: h.shares - qty } : h
          )
        );
      }
      setTradeNotice(`Sold -5 ${activeStock.ticker} (Paper)`);
    }
  };

  const saveSnapshot = async () => {
    try {
      const res = await watchlistApi.savePortfolioSnapshot({
        name: `Snapshot (${new Date().toLocaleDateString()})`,
        cashUsd,
        totalValueUsd: metrics.totalUsd,
        holdingsJson: holdings,
        allocationJson: metrics.allocationData,
        maxDrawdownPct: metrics.dropPct,
        topSector: metrics.topSector.sector,
        topSectorPct: metrics.topSector.pct,
      });
      if (res?.snapshot) {
        setSnapshots((prev) => [res.snapshot, ...prev].slice(0, 5));
        setTradeNotice('Hypothetical portfolio snapshot saved.');
      }
    } catch (err) {
      setTradeNotice(err.message || 'Unable to save snapshot.');
    }
  };

  const resetPortfolio = () => {
    setCashUsd(INITIAL_CASH_USD);
    setHoldings(INITIAL_HOLDINGS);
    setStressTestActive(false);
    setTradeNotice('Reset to starting virtual balance.');
  };

  return (
    <aside className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Paper Portfolio &amp; Risk Check
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
            Simulated trades only · Displayed in {currency}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAllocation((v) => !v)}
            title="Toggle allocation chart"
            aria-label="Toggle allocation chart"
            className={`btn-bubble p-2 border cursor-pointer ${
              showAllocation
                ? 'btn-bubble-active'
                : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={saveSnapshot}
            title="Save hypothetical snapshot"
            aria-label="Save hypothetical snapshot"
            className="btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0284C7] dark:hover:text-[#38BDF8] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetPortfolio}
            title="Reset virtual account"
            aria-label="Reset virtual account"
            className="btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl flex flex-col gap-3.5">
        {isScanningStress && (
          <div
            aria-hidden="true"
            className="eg-stress-scanbar pointer-events-none absolute inset-x-0 top-0 h-8 z-20 bg-gradient-to-b from-transparent via-[#0284C7]/20 dark:via-[#38BDF8]/25 to-transparent border-y border-[#0284C7]/45 dark:border-[#38BDF8]/55"
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5">
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {stressTestActive ? 'Stressed Value' : 'Portfolio Value'}
            </div>
            <div className="font-pixel text-sm sm:text-base text-[#0F172A] dark:text-[#F1F5F9] mt-1">
              <AnimatedNumber
                value={Math.round(metrics.totalConverted)}
                prefix={currCfg.symbol}
                decimals={0}
                durationMs={340}
              />
            </div>
          </div>
          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5">
            <div className="text-xs text-[#475569] dark:text-[#94A3B8]">Available Cash</div>
            <div className="font-pixel text-sm sm:text-base text-[#0F172A] dark:text-[#F1F5F9] mt-1">
              <AnimatedNumber
                value={Math.round(metrics.cashConverted)}
                prefix={currCfg.symbol}
                decimals={0}
                durationMs={320}
              />
            </div>
          </div>
        </div>

        {showAllocation && (
          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-20 h-20 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={metrics.allocationData} dataKey="value" innerRadius={20} outerRadius={34} stroke="none">
                    {metrics.allocationData.map((_, idx) => (
                      <Cell key={idx} fill={ALLOC_COLORS[idx % ALLOC_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Hypothetical Allocation
              </span>
              {metrics.allocationData.slice(0, 4).map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ALLOC_COLORS[idx % ALLOC_COLORS.length] }} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-pixel text-[10px]">
                    {metrics.totalUsd > 0 ? ((item.value / metrics.totalUsd) * 100).toFixed(0) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-3">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#475569] dark:text-[#94A3B8]">
                Top Sector:{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {metrics.topSector.sector}
                </strong>
              </span>
              <span className="font-pixel text-[11px] text-[#0F172A] dark:text-[#F1F5F9]">
                {metrics.topSector.pct.toFixed(1)}% / {SECTOR_CAP_PCT}%
              </span>
            </div>
            <div className="w-full h-2 bg-[#E2E8F0] dark:bg-[#111C33] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  metrics.sectorBreach ? 'bg-[#0284C7] dark:bg-[#38BDF8]' : 'bg-[#475569] dark:bg-[#64748B]'
                }`}
                style={{ width: `${Math.min(100, (metrics.topSector.pct / 60) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
            <span className="text-[#475569] dark:text-[#94A3B8]">
              Max Drop Limit ({MAX_LOSS_LIMIT_PCT}% cap)
            </span>
            <span className="font-pixel text-[11px] text-[#0F172A] dark:text-[#F1F5F9]">
              <AnimatedNumber value={metrics.dropPct} decimals={1} suffix="%" durationMs={320} />{' '}
              {metrics.dropBreach ? '· LIMIT HIT' : '· SAFE'}
            </span>
          </div>
        </div>

        {(metrics.dropBreach || metrics.sectorBreach) && (
          <div className="bg-monochrome-hatch border border-[#0284C7]/50 dark:border-[#38BDF8]/60 rounded-2xl px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
            <span>
              {metrics.dropBreach
                ? `Market drop test exceeds ${MAX_LOSS_LIMIT_PCT}% loss limit.`
                : `${metrics.topSector.sector} exceeds ${SECTOR_CAP_PCT}% sector limit.`}
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={isScanningStress}
          onClick={handleRunStressTest}
          className={`btn-bubble w-full py-2.5 px-4 text-xs font-semibold border flex items-center justify-center gap-2 cursor-pointer ${
            stressTestActive
              ? 'btn-bubble-active'
              : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>
            {isScanningStress
              ? 'Testing Market Drop...'
              : stressTestActive
                ? 'Reset Market Drop Test (-15%)'
                : 'Run Stress Test (-15% Drop)'}
          </span>
        </button>
      </div>

      {activeStock && (
        <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#475569] dark:text-[#94A3B8]">
              Paper Trade:{' '}
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{activeStock.ticker}</strong>
            </span>
            <span className="font-pixel text-[11px] text-[#0F172A] dark:text-[#F1F5F9]">
              {formatCurrencyValue(activeStockPriceDisplay, currency)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => executePaperTrade('BUY')}
              className="btn-bubble py-2 px-3 bg-[#0F172A] dark:bg-[#38BDF8] text-[#F4F7FB] dark:text-[#050914] border border-[#0F172A] dark:border-[#38BDF8] text-xs font-semibold cursor-pointer"
            >
              +5 Paper Buy
            </button>
            <button
              type="button"
              onClick={() => executePaperTrade('SELL')}
              className="btn-bubble py-2 px-3 bg-[#FFFFFF] dark:bg-[#0B1221] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-semibold cursor-pointer"
            >
              -5 Paper Sell
            </button>
          </div>
          {tradeNotice && (
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] text-center">{tradeNotice}</p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <div className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">Paper Holdings</div>
        <div className="divide-y divide-[#CBD5E1] dark:divide-[#1E2E4D] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl bg-[#F4F7FB] dark:bg-[#050914] overflow-hidden">
          {metrics.rows.map((row) => (
            <button
              key={row.ticker}
              type="button"
              onClick={() => onSelectTicker(row.ticker)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#E2E8F0]/60 dark:hover:bg-[#111C33] transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{row.ticker}</div>
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {row.shares} shares ·{' '}
                  {formatCurrencyValue(convertAmount(row.valueUsd, 'USD', currency), currency, { decimals: 0 })}
                </div>
              </div>
              <span className="font-pixel text-xs text-[#0284C7] dark:text-[#38BDF8]">
                {row.weightPct.toFixed(1)}%
              </span>
            </button>
          ))}
        </div>
      </div>

      {snapshots.length > 0 && (
        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-2">
          Saved snapshots: {snapshots.length} (Latest: ${Math.round(snapshots[0].totalValueUsd).toLocaleString()})
        </div>
      )}
    </aside>
  );
};
