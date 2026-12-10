import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Globe, Loader2, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { InteractiveStockChart } from '../components/charts/InteractiveStockChart.jsx';
import { MarketPulseBar } from '../components/dashboard/MarketPulseBar.jsx';
import { PaperPortfolioPanel } from '../components/dashboard/PaperPortfolioPanel.jsx';
import { WatchlistManager } from '../components/dashboard/WatchlistManager.jsx';
import { CompanyDeepDivePanel } from '../components/research/CompanyDeepDivePanel.jsx';
import { useThemeCurrency } from '../hooks/useThemeCurrency.js';
import { marketApi, watchlistApi } from '../services/endpoints.js';
import { CURRENCY_OPTIONS } from '../utils/currency.js';

export const MarketResearch = () => {
  const { currency, setCurrency, selectedTicker, setSelectedTicker } = useThemeCurrency();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [subView, setSubView] = useState('charts'); // 'charts' (exact initial layout) | 'fundamentals' | 'watchlists'
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [indices, setIndices] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [watchlists, setWatchlists] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchFeedback, setSearchFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const loadMarketData = useCallback(async (sector = 'ALL') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const overview = await marketApi.getOverview(sector !== 'ALL' ? { sector } : {});
      setIndices(overview.indices || []);
      const list = overview.stocks || [];
      setStocks(list);
      if (list.length > 0 && !list.some((s) => s.ticker === selectedTicker)) {
        setSelectedTicker(list[0].ticker);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedTicker, setSelectedTicker]);

  const loadWatchlists = useCallback(async () => {
    try {
      const res = await watchlistApi.list();
      setWatchlists(res.watchlists || []);
    } catch {
      // ignore if DB unavailable
    }
  }, []);

  useEffect(() => {
    loadMarketData(sectorFilter);
    loadWatchlists();
  }, [loadMarketData, loadWatchlists, sectorFilter]);

  useEffect(() => {
    const t = searchParams.get('ticker');
    if (t) setSelectedTicker(t.toUpperCase());
  }, [searchParams, setSelectedTicker]);

  const watchlistTickers = useMemo(() => {
    const set = new Set();
    for (const wl of watchlists) {
      for (const item of wl.items || []) {
        if (item.stock?.symbol) set.add(item.stock.symbol);
      }
    }
    return set;
  }, [watchlists]);

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSearchFeedback(null);
    try {
      const res = await marketApi.searchCompanies(q);
      if (res.companies?.length > 0) {
        setSelectedTicker(res.companies[0].ticker);
        setSearchFeedback(`Loaded ${res.companies[0].ticker} (${res.companies[0].name})`);
      } else if (res.secRegistryMatch) {
        const detail = await marketApi.getStock(res.secRegistryMatch.ticker);
        if (detail?.stock) {
          setStocks((prev) => [detail.stock, ...prev.filter((s) => s.ticker !== detail.stock.ticker)]);
          setSelectedTicker(detail.stock.ticker);
          setSearchFeedback(`Resolved ${detail.stock.ticker} via SEC / OpenFIGI`);
        }
      } else {
        setSearchFeedback(`No exact match found for "${q}".`);
      }
    } catch (err) {
      setSearchFeedback(err.message);
    }
  };

  const handleAddToWatchlist = async (stock) => {
    let targetWl = watchlists[0];
    if (!targetWl) {
      const created = await watchlistApi.create({ name: 'My Watchlist' });
      targetWl = created.watchlist;
    }
    await watchlistApi.addItem(targetWl.id, {
      symbol: stock.ticker,
      exchange: stock.exchange,
    });
    await loadWatchlists();
  };

  const handleOpenAiForStock = (ticker) => {
    setSelectedTicker(ticker);
    navigate(`/ai-research?ticker=${encodeURIComponent(ticker)}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-6"
    >
      {/* Global Multi-Currency Switcher Bar (Preserved 1:1 with initial UI) */}
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Global Markets &amp; Live Charts
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Switch display currency across all stock prices, charts, and paper balances.
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Display Currency"
          className="flex flex-wrap items-center gap-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full p-1 self-start sm:self-auto"
        >
          {CURRENCY_OPTIONS.map((opt) => {
            const active = currency === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setCurrency(opt.code)}
                className={`btn-bubble px-3 py-1 font-pixel text-[10px] border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'btn-bubble-active'
                    : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Sub-View Pills & Company Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'charts', label: 'Charts & Paper Portfolio' },
            { id: 'fundamentals', label: 'Filings, XBRL & Compare' },
            { id: 'watchlists', label: `Watchlists (${watchlists.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className={`btn-bubble px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                subView === tab.id
                  ? 'btn-bubble-active'
                  : 'bg-[#FFFFFF] dark:bg-[#0B1221] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-[#475569] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search ticker, Royal Enfield, etc..."
            className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] rounded-full pl-8 pr-3 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none w-52 sm:w-64"
          />
        </form>
      </div>

      {/* Sectoral Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter Stocks by Sector">
        {['ALL', 'Banking', 'Automobile', 'IT', 'Pharmaceutical', 'Energy', 'FMCG', 'Semiconductors'].map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setSectorFilter(sec)}
            className={`btn-bubble px-3 py-1 text-[11px] font-medium border cursor-pointer ${
              sectorFilter === sec
                ? 'btn-bubble-active'
                : 'bg-[#FFFFFF] dark:bg-[#0B1221] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
            }`}
          >
            {sec === 'ALL' ? 'All Sectors' : sec}
          </button>
        ))}
      </div>

      {searchFeedback && (
        <div className="text-xs text-[#0284C7] dark:text-[#38BDF8] bg-[#0284C7]/10 border border-[#0284C7]/30 rounded-xl px-4 py-2">
          {searchFeedback}
        </div>
      )}

      {errorMsg && (
        <div className="text-xs bg-monochrome-hatch border border-dashed border-[#0284C7] rounded-2xl px-4 py-3">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-[#475569]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7]" />
          <span>Loading market overview…</span>
        </div>
      ) : (
        <>
          <MarketPulseBar
            indices={indices}
            stocks={stocks}
            currency={currency}
            selectedTicker={selectedTicker}
            onSelectTicker={setSelectedTicker}
          />

          {subView === 'charts' && (
            <section aria-label="Stock Chart and Paper Portfolio" className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8">
                <InteractiveStockChart
                  stocks={stocks}
                  currency={currency}
                  selectedTicker={selectedTicker}
                  onSelectTicker={setSelectedTicker}
                  onOpenAiResearch={handleOpenAiForStock}
                  onAddToWatchlist={handleAddToWatchlist}
                  watchlistTickers={watchlistTickers}
                />
              </div>
              <div className="xl:col-span-4">
                <PaperPortfolioPanel
                  stocks={stocks}
                  currency={currency}
                  selectedTicker={selectedTicker}
                  onSelectTicker={setSelectedTicker}
                />
              </div>
            </section>
          )}

          {subView === 'fundamentals' && (
            <CompanyDeepDivePanel selectedTicker={selectedTicker} stocks={stocks} />
          )}

          {subView === 'watchlists' && (
            <WatchlistManager
              watchlists={watchlists}
              onRefresh={loadWatchlists}
              onSelectTicker={(sym) => {
                setSelectedTicker(sym);
                setSubView('charts');
              }}
            />
          )}
        </>
      )}
    </motion.div>
  );
};
