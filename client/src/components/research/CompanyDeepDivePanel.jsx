import React, { useEffect, useState } from 'react';
import { Building2, Database, ExternalLink, FileText, GitCompare, Globe2, Loader2, TrendingUp } from 'lucide-react';
import { marketApi } from '../../services/endpoints.js';
import { ComparisonChart } from '../charts/ComparisonChart.jsx';

const TABS = [
  { id: 'financials', label: 'Financials & XBRL', icon: Building2 },
  { id: 'filings', label: 'Official Filings', icon: FileText },
  { id: 'forecast', label: 'Forecast & Backtest', icon: TrendingUp },
  { id: 'compare', label: 'Compare Companies', icon: GitCompare },
  { id: 'macro', label: 'Macro (FRED)', icon: Globe2 },
  { id: 'sources', label: 'Data Sources', icon: Database },
];

export const CompanyDeepDivePanel = ({ selectedTicker, stocks = [] }) => {
  const [activeTab, setActiveTab] = useState('financials');
  const [financials, setFinancials] = useState(null);
  const [filings, setFilings] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [macro, setMacro] = useState(null);
  const [sources, setSources] = useState([]);
  const [compareTickers, setCompareTickers] = useState(['AAPL', 'SAP', 'TCS']);
  const [compared, setCompared] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!selectedTicker) return;
    if (activeTab === 'financials') {
      setLoading(true);
      setError(null);
      marketApi
        .getFinancials(selectedTicker)
        .then((d) => setFinancials(d))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else if (activeTab === 'filings') {
      setLoading(true);
      setError(null);
      marketApi
        .getFilings(selectedTicker)
        .then((d) => setFilings(d))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else if (activeTab === 'forecast') {
      setLoading(true);
      setError(null);
      marketApi
        .getHistory(selectedTicker, '1Y')
        .then((d) => setForecastData(d))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else if (activeTab === 'macro' && !macro) {
      setLoading(true);
      setError(null);
      marketApi
        .getMacro()
        .then((d) => setMacro(d))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else if (activeTab === 'sources' && sources.length === 0) {
      marketApi
        .getDataSources()
        .then((d) => setSources(d.sources || []))
        .catch(() => {});
    } else if (activeTab === 'compare') {
      setLoading(true);
      marketApi
        .compareCompanies(compareTickers)
        .then((d) => setCompared(d.companies || []))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [activeTab, selectedTicker, compareTickers, macro, sources.length]);

  const toggleCompareTicker = (ticker) => {
    setCompareTickers((prev) => {
      if (prev.includes(ticker)) {
        return prev.length > 1 ? prev.filter((t) => t !== ticker) : prev;
      }
      return prev.length >= 4 ? [...prev.slice(1), ticker] : [...prev, ticker];
    });
  };

  return (
    <section className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#CBD5E1] dark:border-[#1E2E4D] pb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Fundamental &amp; Regulatory Research — {selectedTicker}
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Verified SEC EDGAR XBRL facts, official filings, peer comparison, and FRED macro data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`btn-bubble px-3 py-1.5 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] py-4">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
          <span>Fetching data from configured providers…</span>
        </div>
      )}

      {error && (
        <div className="text-xs bg-monochrome-hatch border border-dashed border-[#0284C7] rounded-xl px-4 py-2.5">
          {error}
        </div>
      )}

      {activeTab === 'financials' && financials && (
        <div className="flex flex-col gap-4">
          {financials.snapshot && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Annual Revenue', value: financials.snapshot.revenueBillions ? `$${financials.snapshot.revenueBillions}B` : 'Unavailable' },
                { label: 'Net Margin', value: financials.snapshot.netMarginPct || 'Unavailable' },
                { label: 'Operating Cash Flow', value: financials.snapshot.operatingCashFlowBillions ? `$${financials.snapshot.operatingCashFlowBillions}B` : 'Unavailable' },
                { label: 'Data Classification', value: financials.snapshot.freshnessStatus || 'HISTORICAL' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5"
                >
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">{m.label}</div>
                  <div className="font-pixel text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] mt-1">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                SEC EDGAR XBRL Live Facts ({financials.secXbrlFacts?.provider})
              </span>
              {financials.secXbrlFacts?.sourceUrl && (
                <a
                  href={financials.secXbrlFacts.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline"
                >
                  <span>Raw XBRL JSON</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {financials.secXbrlFacts?.available ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {Object.entries(financials.secXbrlFacts.metrics || {}).map(([metricKey, series]) => {
                  const latest = Array.isArray(series) ? series[0] : null;
                  if (!latest) return null;
                  return (
                    <div key={metricKey} className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-3">
                      <div className="text-[11px] uppercase text-[#475569] dark:text-[#94A3B8]">{metricKey}</div>
                      <div className="font-pixel text-xs text-[#0F172A] dark:text-[#F1F5F9] mt-1">
                        {typeof latest.value === 'number' && Math.abs(latest.value) > 1e6
                          ? `$${(latest.value / 1e9).toFixed(2)}B`
                          : latest.value}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                        {latest.form} · FY{latest.fiscalYear} {latest.fiscalPeriod} ({latest.endDate})
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {financials.secXbrlFacts?.reason ||
                  'Live SEC EDGAR XBRL unavailable for this listing (e.g. non-US primary listing or offline sandbox). Reference snapshot shown above.'}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'filings' && filings && (
        <div className="flex flex-col gap-4">
          {filings.secEdgar?.available && filings.secEdgar.filings?.length > 0 && (
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">
                Live SEC EDGAR Submissions ({filings.secEdgar.entityName})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filings.secEdgar.filings.map((f) => (
                  <a
                    key={f.externalId}
                    href={f.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {f.title}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Filed {f.filingDate} · Acc: {f.accessionNumber}
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {filings.indianDisclosures && (
            <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Indian Exchange Disclosures ({filings.ticker})
                </h4>
                <div className="flex items-center gap-3 text-xs">
                  {filings.indianDisclosures.officialLinks?.nseUrl && (
                    <a
                      href={filings.indianDisclosures.officialLinks.nseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline"
                    >
                      NSE Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {filings.indianDisclosures.officialLinks?.bseUrl && (
                    <a
                      href={filings.indianDisclosures.officialLinks.bseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline"
                    >
                      BSE Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              {filings.indianDisclosures.disclosures?.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {filings.indianDisclosures.disclosures.map((d, idx) => (
                    <a
                      key={idx}
                      href={d.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] flex items-center justify-between"
                    >
                      <span>{d.title} ({d.date})</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {filings.indianDisclosures.reason || filings.indianDisclosures.complianceNotice}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Indexed Research Passages ({filings.referenceFilings?.length || 0})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(filings.referenceFilings || []).map((rf) => (
                <div
                  key={rf.id}
                  className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    <span>{rf.sourceType} · {rf.date}</span>
                    {rf.sourceUrl && (
                      <a href={rf.sourceUrl} target="_blank" rel="noreferrer" className="text-[#0284C7] dark:text-[#38BDF8] hover:underline">
                        Source
                      </a>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{rf.docName}</div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1]">“{rf.passage}”</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compare' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#475569] dark:text-[#94A3B8]">Select up to 4 companies:</span>
            {stocks.map((s) => {
              const selected = compareTickers.includes(s.ticker);
              return (
                <button
                  key={s.ticker}
                  type="button"
                  onClick={() => toggleCompareTicker(s.ticker)}
                  className={`btn-bubble px-3 py-1 text-xs font-semibold border cursor-pointer ${
                    selected
                      ? 'btn-bubble-active'
                      : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D]'
                  }`}
                >
                  {s.ticker}
                </button>
              );
            })}
          </div>

          <ComparisonChart companies={compared} />

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8]">
                  <th className="py-2 pr-3">Ticker</th>
                  <th className="py-2 px-3">Exchange</th>
                  <th className="py-2 px-3">P/E</th>
                  <th className="py-2 px-3">ROE</th>
                  <th className="py-2 px-3">Net Margin</th>
                  <th className="py-2 px-3">Debt/Eq</th>
                  <th className="py-2 pl-3">Data Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1]/60 dark:divide-[#1E2E4D]/60">
                {compared.map((c) => (
                  <tr key={c.ticker}>
                    <td className="py-2.5 pr-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {c.ticker} · {c.name}
                    </td>
                    <td className="py-2.5 px-3">{c.exchange}</td>
                    <td className="py-2.5 px-3 font-pixel text-[11px]">{c.peRatio ? `${c.peRatio}x` : 'N/A'}</td>
                    <td className="py-2.5 px-3 font-pixel text-[11px]">{c.roe}</td>
                    <td className="py-2.5 px-3 font-pixel text-[11px]">{c.netMarginPct}</td>
                    <td className="py-2.5 px-3 font-pixel text-[11px]">{c.debtToEquity}</td>
                    <td className="py-2.5 pl-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {c.freshnessStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'forecast' && forecastData?.forecast && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(forecastData.forecast.horizons || []).map((h) => (
              <div
                key={h.horizon}
                className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <span>{h.label}</span>
                  <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8]">
                    {h.horizon}
                  </span>
                </div>
                <div className="text-xs text-[#334155] dark:text-[#CBD5E1] grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Bear</div>
                    <div className="font-semibold">
                      {forecastData.currency} {h.bearScenario}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#0284C7] dark:text-[#38BDF8]">Neutral</div>
                    <div className="font-semibold">
                      {forecastData.currency} {h.neutralScenario}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Bull</div>
                    <div className="font-semibold">
                      {forecastData.currency} {h.bullScenario}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {forecastData.forecast.backtest?.available && (
            <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Walk-Forward Historical Backtest ({forecastData.forecast.backtest.sampleSize} observations)
                </span>
                <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  Calibrated P(Up): {forecastData.forecast.calibratedDirectionalProbability ?? 'Insufficient sample'}%
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-3">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">MAE</div>
                  <div className="font-pixel text-sm text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                    {forecastData.forecast.backtest.mae}
                  </div>
                </div>
                <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-3">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">RMSE</div>
                  <div className="font-pixel text-sm text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                    {forecastData.forecast.backtest.rmse}
                  </div>
                </div>
                <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-3">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Directional Accuracy</div>
                  <div className="font-pixel text-sm text-[#0284C7] dark:text-[#38BDF8] mt-0.5">
                    {forecastData.forecast.backtest.directionalAccuracyPct}%
                  </div>
                </div>
                <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-3">
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Annualized Volatility</div>
                  <div className="font-pixel text-sm text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                    {forecastData.forecast.backtest.annualizedVolatilityPct}%
                  </div>
                </div>
              </div>

              {Array.isArray(forecastData.forecast.backtest.records) &&
                forecastData.forecast.backtest.records.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8]">
                          <th className="py-1.5 pr-3">Window</th>
                          <th className="py-1.5 px-3">Predicted</th>
                          <th className="py-1.5 px-3">Actual</th>
                          <th className="py-1.5 px-3">Abs Error</th>
                          <th className="py-1.5 pl-3">Direction Match</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#CBD5E1]/50 dark:divide-[#1E2E4D]/50">
                        {forecastData.forecast.backtest.records.slice(-5).map((r) => (
                          <tr key={r.step ?? r.label}>
                            <td className="py-1.5 pr-3">{r.label}</td>
                            <td className="py-1.5 px-3">{r.predicted}</td>
                            <td className="py-1.5 px-3">{r.actual}</td>
                            <td className="py-1.5 px-3">{Math.abs(Number(r.error ?? 0)).toFixed(2)}</td>
                            <td className="py-1.5 pl-3 font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                              {r.directionMatched ? 'Matched' : 'Missed'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                <strong>Model Limitations:</strong> {forecastData.forecast.limitations?.join(' ') || ''}
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'macro' && macro && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {macro.attribution}. Live series require `FRED_API_KEY` in server `.env`.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(macro.indicators || []).map((ind) => (
              <div
                key={ind.seriesId}
                className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#0284C7] dark:text-[#38BDF8] font-pixel">
                  <span>{ind.seriesId}</span>
                  <span>{ind.region}</span>
                </div>
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{ind.title}</div>
                {ind.available ? (
                  <>
                    <div className="font-pixel text-lg text-[#0F172A] dark:text-[#F1F5F9]">
                      {ind.latestValue} {ind.unit}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      As of {ind.latestDate} ({ind.frequency})
                    </div>
                  </>
                ) : (
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{ind.reason}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'sources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sources.map((src) => (
            <div
              key={src.id}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-1.5 text-xs"
            >
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{src.name}</div>
              <div className="text-[11px] text-[#0284C7] dark:text-[#38BDF8] break-all">{src.endpoint}</div>
              <p className="text-[#475569] dark:text-[#94A3B8]"><strong>Auth:</strong> {src.authRequirement}</p>
              <p className="text-[#475569] dark:text-[#94A3B8]"><strong>Terms:</strong> {src.commercialUseRestrictions}</p>
              <p className="text-[#475569] dark:text-[#94A3B8]"><strong>Attribution:</strong> {src.attributionRequirements}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
