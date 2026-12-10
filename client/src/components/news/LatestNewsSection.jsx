import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Database,
  ExternalLink,
  FileCheck2,
  Loader2,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { newsApi } from '../../services/endpoints.js';
import { PRELOADED_FILINGS } from '../../utils/researchTemplates.js';
import { MonochromeEmptyIllustration } from '../common/MonochromeIllustrations.jsx';

const CATEGORY_OPTIONS = [
  'Indian Stock Market',
  'Global Stock Market',
  'Economy',
  'Banking & Finance',
  'Company News',
  'IPO & Investment',
  'Cryptocurrency',
  'Technology & AI',
  'Government Policies',
  'International Economy',
];

export const LatestNewsSection = ({
  compact = false,
  hideFlagged,
  onToggleHideFlagged,
  onInspectStock,
  onViewAllNews,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [marketFilter, setMarketFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('latest');
  const [onlySaved, setOnlySaved] = useState(false);
  const [expandedFilingId, setExpandedFilingId] = useState(null);
  const [items, setItems] = useState([]);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const filingLookup = useMemo(() => new Map(PRELOADED_FILINGS.map((f) => [f.id, f])), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    newsApi
      .list({
        q: searchTerm,
        market: marketFilter,
        category: categoryFilter,
        status: statusFilter,
        dateRange,
        sort: sortOrder,
        hideFlagged: compact ? 'true' : String(hideFlagged),
        page,
        limit: compact ? 3 : 12,
      })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items || []);
        setFlaggedCount(data.flaggedCount ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchTerm, marketFilter, categoryFilter, statusFilter, dateRange, sortOrder, hideFlagged, compact, page]);

  useEffect(() => {
    if (compact) return;
    newsApi
      .listSaved()
      .then((d) => {
        const ids = new Set((d.items || []).map((s) => s.articleId || s.article?.id));
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [compact]);

  const toggleSave = async (item) => {
    const isSaved = savedIds.has(item.id);
    try {
      if (isSaved) {
        await newsApi.removeSaved(item.id);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      } else {
        await newsApi.saveArticle(item);
        setSavedIds((prev) => new Set(prev).add(item.id));
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const displayedNews = useMemo(() => {
    const list = onlySaved ? items.filter((n) => savedIds.has(n.id)) : items;
    return compact ? list.slice(0, 3) : list;
  }, [items, onlySaved, savedIds, compact]);

  const renderBadge = (item) => {
    const label = item.verificationLabel;
    const status = item.status || item.verificationStatus;
    if (label === 'Officially Confirmed' || status === 'VERIFIED FILING' || status === 'VERIFIED_FILING') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0284C7]/10 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] border border-[#0284C7]/30 dark:border-[#38BDF8]/40 font-pixel text-[9px] whitespace-nowrap">
          <FileCheck2 className="w-3 h-3 shrink-0" />
          <span>{label || 'Officially Confirmed'}</span>
        </span>
      );
    }
    if (
      label === 'Independently Corroborated' ||
      label === 'Single-Source Reporting' ||
      status === 'EXCHANGE DATA' ||
      status === 'EXCHANGE_DATA' ||
      status === 'CORROBORATED_NEWS' ||
      status === 'SINGLE_SOURCE'
    ) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] font-pixel text-[9px] whitespace-nowrap">
          <Database className="w-3 h-3 shrink-0" />
          <span>{label || 'Independently Corroborated'}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-monochrome-hatch text-[#475569] dark:text-[#94A3B8] border border-dashed border-[#94A3B8] dark:border-[#334155] font-pixel text-[9px] whitespace-nowrap">
        <AlertOctagon className="w-3 h-3 shrink-0" />
        <span>{label || 'Unverified Claim'}</span>
      </span>
    );
  };

  return (
    <section aria-label="Latest Verified Market News" className="flex flex-col gap-5">
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {compact ? 'Top Verified Market Headlines' : 'Latest News — Rumour Filter'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {compact
              ? 'Top 3 verified exchange and filing updates.'
              : `Checked against primary filings & GDELT index. ${flaggedCount} unverified rumours flagged.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!compact && (
            <>
              <button
                type="button"
                onClick={() => setOnlySaved((v) => !v)}
                className={`btn-bubble px-3.5 py-2 border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  onlySaved
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D]'
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>Saved ({savedIds.size})</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={hideFlagged}
                onClick={onToggleHideFlagged}
                className={`btn-bubble px-4 py-2 border text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap cursor-pointer ${
                  hideFlagged
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                }`}
              >
                <span
                  className={`w-7 h-4 rounded-full relative inline-flex items-center border ${
                    hideFlagged
                      ? 'bg-[#FFFFFF] dark:bg-[#050914] border-[#FFFFFF] dark:border-[#050914]'
                      : 'bg-[#FFFFFF] dark:bg-[#0B1221] border-[#94A3B8] dark:border-[#1E2E4D]'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full transition-transform ${
                      hideFlagged
                        ? 'translate-x-3.5 bg-[#0F172A] dark:bg-[#38BDF8]'
                        : 'translate-x-0.5 bg-[#475569] dark:bg-[#94A3B8]'
                    }`}
                  />
                </span>
                <span>Hide Flagged Rumours</span>
              </button>
            </>
          )}

          {compact && onViewAllNews && (
            <button
              type="button"
              onClick={onViewAllNews}
              className="btn-bubble px-4 py-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>All News &amp; Rumour Filter</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by stock ticker, company, or topic..."
              className="w-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">All Categories</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by market"
              value={marketFilter}
              onChange={(e) => {
                setMarketFilter(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">All Markets</option>
              <option value="US">US Market</option>
              <option value="IN">India (NSE/BSE)</option>
              <option value="EU">Europe</option>
              <option value="GLOBAL">Global</option>
            </select>

            <select
              aria-label="Filter by verification status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">All Classifications</option>
              <option value="Officially Confirmed">Officially Confirmed</option>
              <option value="Independently Corroborated">Independently Corroborated</option>
              <option value="Single-Source Reporting">Single-Source Reporting</option>
              <option value="Unverified Claim">Unverified Claim</option>
            </select>

            <select
              aria-label="Filter by date range"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="ALL">Any Date</option>
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <select
              aria-label="Sort news articles"
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setPage(1);
              }}
              className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="latest">Latest First</option>
              <option value="verified">Highest Verification</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="text-xs bg-monochrome-hatch border border-dashed border-[#0284C7] rounded-2xl px-4 py-2.5">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-8 flex items-center justify-center gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
          <span>Loading verified headlines and open news index…</span>
        </div>
      ) : displayedNews.length === 0 ? (
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          <MonochromeEmptyIllustration />
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            No matching news headlines found
          </p>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Clear your search or filters to view verified corporate filings and exchange data.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setMarketFilter('ALL');
              setCategoryFilter('ALL');
              setStatusFilter('ALL');
              setDateRange('ALL');
              setOnlySaved(false);
            }}
            className="btn-bubble px-4 py-1.5 bg-[#0F172A] dark:bg-[#38BDF8] text-[#F4F7FB] dark:text-[#050914] text-xs font-semibold cursor-pointer mt-1"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className={`grid gap-4 ${compact ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'}`}>
          <AnimatePresence mode="popLayout">
            {displayedNews.map((item) => {
              const isFlagged =
                item.status === 'FLAGGED: RUMOUR / HYPE' ||
                item.verificationStatus === 'FLAGGED_RUMOUR';
              const linkedFiling = item.filingId ? filingLookup.get(item.filingId) : undefined;
              const isExpanded = expandedFilingId === item.id;
              const isSaved = savedIds.has(item.id);

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                    isFlagged
                      ? 'bg-[#F8FAFC]/75 dark:bg-[#070D1A]/75 backdrop-blur-md border-dashed border-[#94A3B8] dark:border-[#334155]'
                      : 'eg-glass-card border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7]/60 dark:hover:border-[#38BDF8]/60'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {renderBadge(item)}
                      <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {item.ticker} · {item.category || 'News'} · {item.timestamp}
                      </span>
                    </div>

                    <h3
                      className={`text-sm sm:text-base font-semibold leading-snug ${
                        isFlagged
                          ? 'text-[#475569] dark:text-[#94A3B8] line-through decoration-[#94A3B8] dark:decoration-[#475569]'
                          : 'text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      <Link
                        to={`/news/${encodeURIComponent(item.id)}`}
                        className="hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors"
                      >
                        {item.headline}
                      </Link>
                    </h3>

                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                      {item.summary}
                    </p>

                    {isFlagged && item.manipulationReason && (
                      <div className="bg-[#FFFFFF] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Flagged: </span>
                        {item.manipulationReason}
                      </div>
                    )}

                    {isExpanded && linkedFiling && (
                      <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#0284C7]/40 dark:border-[#38BDF8]/40 rounded-xl p-3 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mb-1">
                          {linkedFiling.docName} · {linkedFiling.date}
                        </div>
                        “{linkedFiling.passage}”
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
                    <div className="flex items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      <span>{item.source}</span>
                      {item.originalUrl && (
                        <a
                          href={item.originalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-0.5 hover:underline"
                        >
                          <span>Source</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!compact && (
                        <button
                          type="button"
                          onClick={() => toggleSave(item)}
                          aria-label={isSaved ? 'Remove saved article' : 'Save article'}
                          className="btn-bubble p-1.5 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                          ) : (
                            <Bookmark className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      {linkedFiling && !compact && (
                        <button
                          type="button"
                          onClick={() => setExpandedFilingId(isExpanded ? null : item.id)}
                          className="btn-bubble px-3 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          {isExpanded ? 'Hide Source' : 'View Filing'}
                        </button>
                      )}
                      <Link
                        to={`/news/${encodeURIComponent(item.id)}`}
                        className="btn-bubble px-3 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" />
                        <span>Research</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => onInspectStock(item.ticker)}
                        className="btn-bubble px-3 py-1 bg-[#0F172A] dark:bg-[#38BDF8] text-[#F4F7FB] dark:text-[#050914] border border-[#0F172A] dark:border-[#38BDF8] text-[11px] font-semibold cursor-pointer"
                      >
                        Chart {item.ticker}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {!compact && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-bubble px-3.5 py-1.5 text-xs border border-[#CBD5E1] dark:border-[#1E2E4D] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="btn-bubble px-3.5 py-1.5 text-xs border border-[#CBD5E1] dark:border-[#1E2E4D] disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
};
