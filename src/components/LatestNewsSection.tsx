import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Database,
  FileCheck2,
  Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { VERIFIED_FILINGS } from '../data/marketData';
import { NEWS_ITEMS } from '../data/newsData';
import { NewsItem, VerificationStatus } from '../types';
import { MonochromeEmptyIllustration } from './MonochromeIllustrations';

interface LatestNewsSectionProps {
  compact?: boolean;
  hideFlagged: boolean;
  onToggleHideFlagged: () => void;
  onInspectStock: (ticker: string) => void;
  onViewAllNews?: () => void;
}

export const LatestNewsSection: React.FC<LatestNewsSectionProps> = ({
  compact = false,
  hideFlagged,
  onToggleHideFlagged,
  onInspectStock,
  onViewAllNews,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFilingId, setExpandedFilingId] = useState<string | null>(null);

  const filingLookup = useMemo(() => {
    return new Map(VERIFIED_FILINGS.map((f) => [f.id, f]));
  }, []);

  const displayedNews = useMemo(() => {
    if (compact) {
      return NEWS_ITEMS.filter((n) => n.status !== 'FLAGGED: RUMOUR / HYPE').slice(0, 3);
    }
    let list = hideFlagged
      ? NEWS_ITEMS.filter((n) => n.status !== 'FLAGGED: RUMOUR / HYPE')
      : NEWS_ITEMS;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (n) =>
          n.ticker.toLowerCase().includes(q) ||
          n.headline.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q)
      );
    }
    return list;
  }, [compact, hideFlagged, searchTerm]);

  const flaggedCount = useMemo(
    () => NEWS_ITEMS.filter((n) => n.status === 'FLAGGED: RUMOUR / HYPE').length,
    []
  );

  const renderBadge = (status: VerificationStatus) => {
    if (status === 'VERIFIED FILING') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0284C7]/10 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] border border-[#0284C7]/30 dark:border-[#38BDF8]/40 font-pixel text-[9px] whitespace-nowrap">
          <FileCheck2 className="w-3 h-3 shrink-0" />
          <span>VERIFIED FILING</span>
        </span>
      );
    }
    if (status === 'EXCHANGE DATA') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] font-pixel text-[9px] whitespace-nowrap">
          <Database className="w-3 h-3 shrink-0" />
          <span>EXCHANGE DATA</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-monochrome-hatch text-[#475569] dark:text-[#94A3B8] border border-dashed border-[#94A3B8] dark:border-[#334155] font-pixel text-[9px] whitespace-nowrap">
        <AlertOctagon className="w-3 h-3 shrink-0" />
        <span>FLAGGED: RUMOUR</span>
      </span>
    );
  };

  return (
    <section aria-label="Latest Verified Market News" className="flex flex-col gap-5">
      {/* Header */}
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {compact ? 'Top Verified Market Headlines' : 'Latest News — Rumour Filter'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            {compact
              ? 'Top 3 verified exchange and filing updates.'
              : `Every headline is checked against official filings. ${flaggedCount} unverified rumours flagged.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!compact && (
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

      {/* Search Filter Bar */}
      {!compact && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by stock ticker or keyword..."
            className="w-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>
      )}

      {/* 2-Column News Grid or Empty-State */}
      {displayedNews.length === 0 ? (
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          <MonochromeEmptyIllustration />
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            No matching news headlines found
          </p>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Clear your search query to view verified corporate filings and exchange data.
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="btn-bubble px-4 py-1.5 bg-[#0F172A] dark:bg-[#38BDF8] text-[#F4F7FB] dark:text-[#050914] text-xs font-semibold cursor-pointer mt-1"
          >
            Clear Filter
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-4 ${
            compact ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          <AnimatePresence mode="popLayout">
            {displayedNews.map((item: NewsItem) => {
              const isFlagged = item.status === 'FLAGGED: RUMOUR / HYPE';
              const linkedFiling = item.filingId ? filingLookup.get(item.filingId) : undefined;
              const isExpanded = expandedFilingId === item.id;

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.95,
                    height: 0,
                    paddingTop: 0,
                    paddingBottom: 0,
                    overflow: 'hidden',
                  }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                    isFlagged
                      ? 'bg-[#F8FAFC]/75 dark:bg-[#070D1A]/75 backdrop-blur-md border-dashed border-[#94A3B8] dark:border-[#334155]'
                      : 'eg-glass-card border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7]/60 dark:hover:border-[#38BDF8]/60'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {renderBadge(item.status)}
                      <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {item.ticker} · {item.timestamp}
                      </span>
                    </div>

                    <h3
                      className={`text-sm sm:text-base font-semibold leading-snug ${
                        isFlagged
                          ? 'text-[#475569] dark:text-[#94A3B8] line-through decoration-[#94A3B8] dark:decoration-[#475569]'
                          : 'text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {item.headline}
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

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
                    <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{item.source}</span>
                    <div className="flex items-center gap-2">
                      {linkedFiling && !compact && (
                        <button
                          type="button"
                          onClick={() => setExpandedFilingId(isExpanded ? null : item.id)}
                          className="btn-bubble px-3 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          {isExpanded ? 'Hide Source' : 'View Filing'}
                        </button>
                      )}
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
    </section>
  );
};
