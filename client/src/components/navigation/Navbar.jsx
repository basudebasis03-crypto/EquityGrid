import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EquityGridLogo } from '../common/EquityGridLogo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useThemeCurrency } from '../../hooks/useThemeCurrency.js';

const NAV_ITEMS = [
  { path: '/', label: 'Home' },
  { path: '/news', label: 'Latest News' },
  { path: '/research', label: 'Market Research' },
  { path: '/ai-research', label: 'AI Chat' },
  { path: '/about', label: 'About' },
];

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useThemeCurrency();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8FAFC]/75 dark:bg-[#040711]/75 backdrop-blur-xl border-b border-[#CBD5E1]/80 dark:border-[#1E2E4D]/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="cursor-pointer focus:outline-none shrink-0"
        >
          <EquityGridLogo variant="header" />
        </Link>

        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`btn-bubble px-3.5 py-1.5 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'btn-bubble-active'
                    : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent hover:bg-[#FFFFFF] dark:hover:bg-[#0B1221] hover:border-[#CBD5E1] dark:hover:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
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

          {user ? (
            <div className="relative hidden sm:flex items-center gap-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full pl-1.5 pr-1 py-1">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-expanded={accountMenuOpen}
                aria-label="Open account menu"
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="w-6 h-6 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] font-pixel text-[10px] flex items-center justify-center shrink-0"
                >
                  {user.initials}
                </span>
                <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] max-w-[130px] truncate px-1">
                  {user.email}
                </span>
                <ChevronDown className="w-3 h-3 text-[#475569] dark:text-[#94A3B8] mr-1" />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-bubble px-2.5 py-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3 h-3 text-[#0284C7] dark:text-[#38BDF8]" />
                <span>Sign Out</span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl shadow-xl p-1.5 z-50 flex flex-col gap-0.5">
                  <Link
                    to="/dashboard"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F7FB] dark:hover:bg-[#111C33]"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F7FB] dark:hover:bg-[#111C33]"
                  >
                    <User className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F4F7FB] dark:hover:bg-[#111C33]"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Settings</span>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/register"
              className="btn-bubble btn-bubble-cyan px-3.5 py-1.5 border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Create Account</span>
            </Link>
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
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`btn-bubble px-3.5 py-2 text-xs font-semibold border whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'btn-bubble-active'
                        : 'bg-[#FFFFFF] dark:bg-[#0B1221] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {user && (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-bubble px-3.5 py-2 text-xs font-semibold border bg-[#FFFFFF] dark:bg-[#0B1221] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D]"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-bubble px-3.5 py-2 text-xs font-semibold border bg-[#FFFFFF] dark:bg-[#0B1221] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D]"
                  >
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-bubble px-3.5 py-2 text-xs font-semibold border bg-[#FFFFFF] dark:bg-[#0B1221] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D]"
                  >
                    Settings
                  </Link>
                </>
              )}
            </div>

            {user && (
              <div className="sm:hidden flex items-center justify-between gap-2 pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] font-pixel text-[10px] flex items-center justify-center shrink-0">
                    {user.initials}
                  </span>
                  <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {user.email}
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
  );
};
