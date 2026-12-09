import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Globe,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AboutSection } from './components/AboutSection';
import { AiResearchChat } from './components/AiResearchChat';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { AuthPage } from './components/AuthPage';
import { EquityGridLogo, TypewriterWordmark } from './components/EquityGridLogo';
import { InteractiveStockChart } from './components/InteractiveStockChart';
import { LatestNewsSection } from './components/LatestNewsSection';
import { MarketPulseBar } from './components/MarketPulseBar';
import { MonochromeHeroIllustration } from './components/MonochromeIllustrations';
import { PaperPortfolioPanel } from './components/PaperPortfolioPanel';
import { STOCK_PROFILES } from './data/marketData';
import { AuthUser, CurrencyCode, NavSection } from './types';
import { CURRENCY_OPTIONS } from './utils/currency';

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'news', label: 'Latest News' },
  { id: 'research', label: 'Market Research' },
  { id: 'chat', label: 'AI Chat' },
  { id: 'about', label: 'About' },
];

const PROTECTED_SECTIONS = new Set<NavSection>(['news', 'research', 'chat']);

const SECTION_LABELS: Record<NavSection, string> = {
  home: 'Home',
  news: 'Latest Market News',
  research: 'Market Research',
  chat: 'AI Research Chat',
  about: 'About',
};

const THEME_STORAGE_KEY = 'equitygrid_theme_v1';
const CURRENCY_STORAGE_KEY = 'equitygrid_currency_v1';
const AUTH_SESSION_STORAGE_KEY = 'equitygrid_auth_session_v1';

interface PendingNavTarget {
  section: NavSection;
  ticker?: string;
  openAiForTicker?: string;
}

const sectionMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
};

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [selectedTicker, setSelectedTicker] = useState<string>('AAPL');
  const [hideFlaggedRumours, setHideFlaggedRumours] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [aiOpenRequest, setAiOpenRequest] = useState<{ ticker: string; nonce: number } | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      if (parsed && typeof parsed.email === 'string' && parsed.email.includes('@')) {
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [authViewOpen, setAuthViewOpen] = useState<boolean>(false);
  const [pendingTarget, setPendingTarget] = useState<PendingNavTarget | null>(null);

  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
      if (saved && CURRENCY_OPTIONS.some((c) => c.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'USD';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      if (authUser) {
        localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(authUser));
      } else {
        localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [authUser]);

  const applyNavigation = (target: PendingNavTarget) => {
    if (target.ticker && STOCK_PROFILES.some((s) => s.ticker === target.ticker)) {
      setSelectedTicker(target.ticker);
    }
    if (target.openAiForTicker) {
      setSelectedTicker(target.openAiForTicker);
      setAiOpenRequest({ ticker: target.openAiForTicker, nonce: Date.now() });
    } else if (target.section === 'chat') {
      setAiOpenRequest(null);
    }
    setActiveNav(target.section);
    setAuthViewOpen(false);
    setPendingTarget(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (section: NavSection) => {
    if (PROTECTED_SECTIONS.has(section) && !authUser) {
      setPendingTarget({ section });
      setAuthViewOpen(true);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    applyNavigation({ section });
  };

  const handleOpenAuthScreen = () => {
    setPendingTarget(null);
    setAuthViewOpen(true);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthenticated = (user: AuthUser) => {
    setAuthUser(user);
    if (pendingTarget) {
      applyNavigation(pendingTarget);
    } else {
      setAuthViewOpen(false);
      setActiveNav('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSignOut = () => {
    setAuthUser(null);
    setAuthViewOpen(false);
    setPendingTarget(null);
    setAiOpenRequest(null);
    if (PROTECTED_SECTIONS.has(activeNav)) {
      setActiveNav('home');
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectStock = (ticker: string) => {
    if (!authUser) {
      setPendingTarget({ section: 'research', ticker });
      setAuthViewOpen(true);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    applyNavigation({ section: 'research', ticker });
  };

  const handleOpenAiForStock = (ticker: string) => {
    if (!authUser) {
      setPendingTarget({ section: 'chat', openAiForTicker: ticker });
      setAuthViewOpen(true);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    applyNavigation({ section: 'chat', openAiForTicker: ticker });
  };

  const handleBackFromAuth = () => {
    setAuthViewOpen(false);
    setPendingTarget(null);
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col text-[#0F172A] dark:text-[#F1F5F9]">
      <AmbientBackdrop />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Sticky Top Header: Logo + 5 Tabs + Theme Toggle + Auth Trigger / User Profile Pill */}
        <header className="sticky top-0 z-40 bg-[#F8FAFC]/75 dark:bg-[#040711]/75 backdrop-blur-xl border-b border-[#CBD5E1]/80 dark:border-[#1E2E4D]/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="cursor-pointer focus:outline-none shrink-0"
          >
            <EquityGridLogo variant="header" />
          </button>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = !authViewOpen && activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`btn-bubble px-3.5 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'btn-bubble-active'
                      : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent hover:bg-[#FFFFFF] dark:hover:bg-[#0B1221] hover:border-[#CBD5E1] dark:hover:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Unrestricted Dark / Light Toggle + Login / Profile Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-pressed={isDark}
              className="btn-bubble px-3 py-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {authUser ? (
              <div className="hidden sm:flex items-center gap-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full pl-1.5 pr-1 py-1">
                <span
                  aria-hidden="true"
                  className="w-6 h-6 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] font-pixel text-[10px] flex items-center justify-center shrink-0"
                >
                  {authUser.initials}
                </span>
                <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] max-w-[140px] truncate px-1">
                  {authUser.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-bubble px-2.5 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleOpenAuthScreen}
                className="btn-bubble btn-bubble-cyan px-3.5 py-1.5 border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Create Account</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden btn-bubble p-2 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Mobile Navigation"
              className="lg:hidden border-t border-[#CBD5E1] dark:border-[#1E2E4D] bg-[#F4F7FB] dark:bg-[#050914] px-4 py-3 flex flex-col gap-3"
            >
              <div className="flex flex-wrap gap-2">
                {NAV_ITEMS.map((item) => {
                  const isActive = !authViewOpen && activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`btn-bubble px-3.5 py-2 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'btn-bubble-active'
                          : 'bg-[#FFFFFF] dark:bg-[#0B1221] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {authUser && (
                <div className="sm:hidden flex items-center justify-between gap-2 pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] font-pixel text-[10px] flex items-center justify-center shrink-0">
                      {authUser.initials}
                    </span>
                    <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {authUser.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="btn-bubble px-3 py-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 flex flex-col">
        <AnimatePresence mode="wait">
          {/* Email Auth Gate View */}
          {authViewOpen ? (
            <motion.div key="view-auth" {...sectionMotion} className="flex-1 flex flex-col">
              <AuthPage
                redirectLabel={pendingTarget ? SECTION_LABELS[pendingTarget.section] : undefined}
                onAuthenticated={handleAuthenticated}
                onBackToHome={handleBackFromAuth}
              />
            </motion.div>
          ) : (
            <>
              {/* 1. Minimal Home Landing Page */}
              {activeNav === 'home' && (
                <motion.section
                  key="view-home"
                  {...sectionMotion}
                  aria-label="EquityGrid Landing"
                  className="flex-1 flex flex-col items-center justify-center py-8 sm:py-14 text-center"
                >
                  <div className="w-full max-w-3xl flex flex-col items-center gap-6">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <EquityGridLogo variant="hero" showWordmark={false} />
                    </motion.div>

                    <div className="flex flex-col items-center gap-3">
                      <h1 className="font-pixel text-2xl sm:text-4xl tracking-tight text-balance">
                        <TypewriterWordmark />
                      </h1>
                      <p className="text-base sm:text-lg text-[#475569] dark:text-[#94A3B8] max-w-2xl text-balance leading-relaxed">
                        Multi-Agent Market Intelligence &amp; Verified Equity Research
                      </p>
                    </div>

                    <div className="w-full py-2">
                      <MonochromeHeroIllustration />
                    </div>

                    {/* ONLY 3 Gateway Bubble Buttons */}
                    <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => navigateTo('chat')}
                        className="btn-bubble btn-bubble-cyan px-6 py-3 border text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>Launch AI Research</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => navigateTo('research')}
                        className="btn-bubble px-5 py-3 bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 backdrop-blur-sm text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                        <span>Explore Live Markets</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => navigateTo('news')}
                        className="btn-bubble px-5 py-3 bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 backdrop-blur-sm text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Newspaper className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                        <span>Latest Market News</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.section>
              )}

              {/* 2. Latest News View (Protected) */}
              {activeNav === 'news' && authUser && (
                <motion.div key="view-news" {...sectionMotion}>
                  <LatestNewsSection
                    hideFlagged={hideFlaggedRumours}
                    onToggleHideFlagged={() => setHideFlaggedRumours((v) => !v)}
                    onInspectStock={handleInspectStock}
                  />
                </motion.div>
              )}

              {/* 3. Market Research & Multi-Currency Charts View (Protected) */}
              {activeNav === 'research' && authUser && (
                <motion.div key="view-research" {...sectionMotion} className="flex flex-col gap-6">
                  {/* Global Multi-Currency Switcher Bar */}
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

                  <MarketPulseBar
                    currency={currency}
                    selectedTicker={selectedTicker}
                    onSelectTicker={setSelectedTicker}
                  />

                  <section
                    aria-label="Stock Chart and Paper Portfolio"
                    className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
                  >
                    <div className="xl:col-span-8">
                      <InteractiveStockChart
                        stocks={STOCK_PROFILES}
                        currency={currency}
                        selectedTicker={selectedTicker}
                        onSelectTicker={setSelectedTicker}
                        onOpenAiResearch={handleOpenAiForStock}
                      />
                    </div>
                    <div className="xl:col-span-4">
                      <PaperPortfolioPanel
                        stocks={STOCK_PROFILES}
                        currency={currency}
                        selectedTicker={selectedTicker}
                        onSelectTicker={setSelectedTicker}
                      />
                    </div>
                  </section>
                </motion.div>
              )}

              {/* 4. AI Chat Workspace (Protected) */}
              {activeNav === 'chat' && authUser && (
                <motion.div key="view-chat" {...sectionMotion}>
                  <AiResearchChat
                    selectedTicker={selectedTicker}
                    onSelectTicker={setSelectedTicker}
                    openRequest={aiOpenRequest}
                  />
                </motion.div>
              )}

              {/* 5. About Page */}
              {activeNav === 'about' && (
                <motion.div key="view-about" {...sectionMotion}>
                  <AboutSection onBackToHome={() => navigateTo('home')} />
                </motion.div>
              )}
            </>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#CBD5E1]/80 dark:border-[#1E2E4D]/80 bg-[#F8FAFC]/75 dark:bg-[#040711]/75 backdrop-blur-xl mt-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <span>EquityGrid · Verified Market Research</span>
          <span>Educational research only · Not investment advice · Paper trades only</span>
        </div>
      </footer>
      </div>
    </div>
  );
}
