import React, { useEffect, useState } from 'react';
import { BarChart3, BookmarkCheck, FileText, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DisclaimerBanner } from '../components/common/DisclaimerBanner.jsx';
import { WatchlistManager } from '../components/dashboard/WatchlistManager.jsx';
import { ResearcherGuidancePanel } from '../components/research/ResearcherGuidancePanel.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { newsApi, researchApi, watchlistApi } from '../services/endpoints.js';

export const Dashboard = () => {
  const { user } = useAuth();
  const [watchlists, setWatchlists] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [savedNews, setSavedNews] = useState([]);

  const loadAll = () => {
    watchlistApi.list().then((d) => setWatchlists(d.watchlists || [])).catch(() => {});
    researchApi.listSessions().then((d) => setSessions(d.sessions || [])).catch(() => {});
    newsApi.listSaved().then((d) => setSavedNews(d.items || [])).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8]">
            RESEARCHER WORKSPACE
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
            Role: {user?.role} · Experience Level: {user?.experienceLevel} · Plan: {user?.subscriptionTier}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/ai-research" className="btn-bubble btn-bubble-cyan px-4 py-2 text-xs font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>New AI Research</span>
          </Link>
          <Link to="/research" className="btn-bubble px-4 py-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Market Explorer</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
            <FileText className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Saved AI Research Sessions</span>
          </div>
          <div className="font-pixel text-2xl mt-2 text-[#0F172A] dark:text-[#F1F5F9]">{sessions.length}</div>
        </div>
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
            <BarChart3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Active Watchlists</span>
          </div>
          <div className="font-pixel text-2xl mt-2 text-[#0F172A] dark:text-[#F1F5F9]">{watchlists.length}</div>
        </div>
        <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
            <BookmarkCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Saved News Articles</span>
          </div>
          <div className="font-pixel text-2xl mt-2 text-[#0F172A] dark:text-[#F1F5F9]">{savedNews.length}</div>
        </div>
      </div>

      <WatchlistManager watchlists={watchlists} onRefresh={loadAll} />

      <ResearcherGuidancePanel initialLevel={user?.experienceLevel || 'BEGINNER'} />

      <DisclaimerBanner />
    </div>
  );
};
