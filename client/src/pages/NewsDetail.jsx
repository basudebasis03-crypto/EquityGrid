import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  ExternalLink,
  FileCheck2,
  Globe2,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, useParams } from 'react-router-dom';
import { newsApi } from '../services/endpoints.js';

const ASSISTANT_PROMPTS = [
  'Explain this news in detail.',
  'What is the economic impact?',
  'Which companies may be affected?',
  'What do official reports say?',
  'Show historical background.',
];

export const NewsDetail = () => {
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [article, setArticle] = useState(null);
  const [research, setResearch] = useState(null);
  const [relatedNews, setRelatedNews] = useState([]);
  const [isSaved, setIsSaved] = useState(false);

  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setQaHistory([]);

    Promise.all([newsApi.getResearch(id), newsApi.listSaved().catch(() => ({ items: [] }))])
      .then(([resData, savedData]) => {
        if (cancelled) return;
        setArticle(resData.article);
        setResearch(resData.research);
        setRelatedNews(resData.relatedNews || []);
        const savedSet = new Set((savedData.items || []).map((s) => s.articleId || s.article?.id));
        setIsSaved(savedSet.has(resData.article?.id));
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.response?.data?.error?.message || err.message || 'Unable to load news research.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleToggleBookmark = async () => {
    if (!article) return;
    try {
      if (isSaved) {
        await newsApi.removeSaved(article.id);
        setIsSaved(false);
      } else {
        await newsApi.bookmark(article.id);
        setIsSaved(true);
      }
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleAsk = async (promptText) => {
    const cleanQ = String(promptText || question).trim();
    if (!cleanQ || asking || !article) return;

    const userMsg = { role: 'user', content: cleanQ };
    setQaHistory((prev) => [...prev, userMsg]);
    setQuestion('');
    setAskError(null);
    setAsking(true);

    try {
      const res = await newsApi.askAssistant(article.id, {
        question: cleanQ,
        history: qaHistory,
      });
      setQaHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          citations: res.citations || [],
          disclaimer: res.disclaimer,
        },
      ]);
    } catch (err) {
      setAskError(err?.response?.data?.error?.message || err.message || 'Failed to query News Assistant.');
    } finally {
      setAsking(false);
    }
  };

  const sec = research?.sectionsJson || {};
  const verificationLabel = article?.verificationLabel || research?.verificationNote || 'Independently Corroborated';
  const isUnverified = verificationLabel === 'Unverified Claim';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/news"
            className="btn-bubble px-4 py-2 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Verified News</span>
          </Link>

          {article && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-pixel text-[10px] border ${
                  isUnverified
                    ? 'bg-monochrome-hatch border-dashed border-[#94A3B8] text-[#475569] dark:text-[#94A3B8]'
                    : 'bg-[#0284C7]/10 dark:bg-[#38BDF8]/15 border-[#0284C7]/35 dark:border-[#38BDF8]/40 text-[#0284C7] dark:text-[#38BDF8]'
                }`}
              >
                {isUnverified ? <ShieldAlert className="w-3.5 h-3.5" /> : <FileCheck2 className="w-3.5 h-3.5" />}
                <span>{verificationLabel}</span>
              </span>

              <button
                type="button"
                onClick={handleToggleBookmark}
                className="btn-bubble px-3.5 py-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isSaved ? <BookmarkCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{isSaved ? 'Bookmarked' : 'Bookmark'}</span>
              </button>

              {article.originalUrl && (
                <a
                  href={article.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-bubble btn-bubble-cyan px-3.5 py-1.5 border text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Original Publisher</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-10 flex items-center justify-center gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Building deep publisher &amp; macro research dossier…</span>
          </div>
        ) : errorMsg ? (
          <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
            {errorMsg}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 flex flex-col gap-5">
              {/* Publisher Header Card */}
              <article className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                  <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8]">
                    {article.ticker || 'MARKET'}
                  </span>
                  <span>·</span>
                  <span>{article.category || 'Financial News'}</span>
                  <span>·</span>
                  <span>{sec.publisherName || article.source}</span>
                  <span>·</span>
                  <span>{sec.publicationDateTime || article.publishedAt || article.timestamp}</span>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                  {sec.originalHeadline || article.headline}
                </h1>

                <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4">
                  <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] mb-1">
                    Confirmed Publisher Reporting (Attribution Preserved)
                  </div>
                  <p className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                    {sec.whatActuallyHappened || article.summary}
                  </p>
                </div>

                <div className="bg-[#E2E8F0]/55 dark:bg-[#111C33] border border-[#0284C7]/40 dark:border-[#38BDF8]/40 rounded-2xl p-4">
                  <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] mb-1">
                    AI-Generated Research Summary (Distinct From Original Publisher Text)
                  </div>
                  <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {sec.detailedAiSummary}
                  </p>
                </div>
              </article>

              {/* Context & Analysis Sections */}
              <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
                {[
                  { title: 'Why It Happened', body: sec.whyItHappened },
                  { title: 'Background & Historical Context', body: sec.backgroundAndHistoricalContext },
                  { title: 'Financial Impact', body: sec.financialImpact },
                  { title: 'Macroeconomic Impact', body: sec.economicImpact },
                  { title: 'Impact on Indian Stock Market (NSE / BSE)', body: sec.impactOnIndianStockMarket },
                  { title: 'International Market Impact', body: sec.internationalMarketImpact },
                  { title: 'Possible Future Implications (Scenario View)', body: sec.possibleFutureImplications },
                ].map(
                  (block) =>
                    block.body && (
                      <div key={block.title} className="border-b border-[#CBD5E1]/70 dark:border-[#1E2E4D]/70 pb-3.5 last:border-none last:pb-0">
                        <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                          {block.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                          {block.body}
                        </p>
                      </div>
                    )
                )}
              </div>

              {/* Entities, Statistics, Official Reports & Sources */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    <Building2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Companies, Institutions &amp; People</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(sec.importantCompaniesAndInstitutions || []).map((c, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                  <ul className="list-disc pl-4 text-xs text-[#475569] dark:text-[#94A3B8] flex flex-col gap-1">
                    {(sec.peopleInvolved || []).map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    <TrendingUp className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Supporting Statistics &amp; Official Reports</span>
                  </div>
                  <ul className="list-disc pl-4 text-xs text-[#334155] dark:text-[#CBD5E1] flex flex-col gap-1">
                    {(sec.supportingStatistics || []).map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-[#CBD5E1]/60 dark:border-[#1E2E4D]/60 flex flex-col gap-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                    {(sec.officialReports || []).map((rep, idx) => (
                      <p key={idx}>{rep}</p>
                    ))}
                  </div>
                </div>
              </div>

              <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <Globe2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>Primary Sources &amp; Clickable References</span>
                </div>
                <div className="flex flex-col gap-2">
                  {(sec.sourcesAndReferences || []).map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          [{idx + 1}] {src.title}
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {src.verificationStatus} · {src.publishedAt}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sidebar: News Research Assistant + Related News */}
            <aside className="lg:col-span-4 flex flex-col gap-5 sticky top-20">
              <div className="eg-glass-card border border-[#0284C7]/45 dark:border-[#38BDF8]/45 rounded-2xl p-5 flex flex-col gap-3.5">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    News Research Assistant
                  </h2>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Ask follow-up questions anchored strictly in this disclosure and linked official filings.
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {ASSISTANT_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={asking}
                      onClick={() => handleAsk(p)}
                      className="btn-bubble px-2.5 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] text-[#0F172A] dark:text-[#F1F5F9] text-left cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                {qaHistory.length > 0 && (
                  <div className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto pr-1 pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
                    {qaHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl p-3 text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] self-end max-w-[90%]'
                            : 'bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9]'
                        }`}
                      >
                        <p>{msg.content}</p>
                        {Array.isArray(msg.citations) && msg.citations.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2 pt-1.5 border-t border-[#CBD5E1]/60 dark:border-[#1E2E4D]/60">
                            {msg.citations.map((c, cIdx) => (
                              <a
                                key={cIdx}
                                href={c.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-[#0284C7] dark:text-[#38BDF8] underline inline-flex items-center gap-0.5"
                              >
                                [{cIdx + 1}] {c.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {askError && (
                  <div className="text-xs text-[#0284C7] dark:text-[#38BDF8]">{askError}</div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAsk(question);
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about impact, filings, companies..."
                    className="flex-1 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
                  />
                  <button
                    type="submit"
                    disabled={asking || !question.trim()}
                    aria-label="Send follow-up news question"
                    className="btn-bubble btn-bubble-cyan px-3 py-2 border text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    {asking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  </button>
                </form>
              </div>

              {relatedNews.length > 0 && (
                <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col gap-3">
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">Related News</h2>
                  <div className="flex flex-col gap-2.5">
                    {relatedNews.map((rel) => (
                      <Link
                        key={rel.id}
                        to={`/news/${encodeURIComponent(rel.id)}`}
                        className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] rounded-xl p-3 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-[#0284C7] dark:text-[#38BDF8] font-pixel">
                          <span>{rel.ticker}</span>
                          <span>{rel.verificationLabel}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2">
                          {rel.headline}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
    </motion.div>
  );
};