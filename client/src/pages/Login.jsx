import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { EquityGridLogo, TypewriterWordmark } from '../components/common/EquityGridLogo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { authApi } from '../services/endpoints.js';

export const Login = () => {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectLabel = location.state?.redirectLabel;
  const fromPath = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [coldStartNotice, setColdStartNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleStatus, setGoogleStatus] = useState(null);

  useEffect(() => {
    authApi
      .googleStatus()
      .then((d) => setGoogleStatus(d))
      .catch(() => {});
  }, []);

  if (!loading && user) {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    setColdStartNotice(false);
    const wakeTimer = window.setTimeout(() => setColdStartNotice(true), 3500);
    try {
      await login({ email: email.trim().toLowerCase(), password });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed.');
    } finally {
      window.clearTimeout(wakeTimer);
      setColdStartNotice(false);
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Sign In to EquityGrid" className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10 px-2">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="eg-glass-card w-full max-w-[460px] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-[20px] p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <EquityGridLogo variant="hero" showWordmark={false} />
          <div className="flex flex-col items-center gap-1.5 mt-1">
            <h1 className="font-pixel text-xl sm:text-2xl tracking-tight">
              <TypewriterWordmark />
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-sm">
              Sign in with your EquityGrid account to access verified market intelligence &amp; AI research.
            </p>
          </div>

          {redirectLabel && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8FAFC]/80 dark:bg-[#040711]/70 border border-[#CBD5E1] dark:border-[#1E2E4D] text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Continuing to {redirectLabel}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-center gap-2">
          <span className="px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-[#38BDF8] text-[#F8FAFC] dark:text-[#040711] text-xs font-semibold">
            Sign In
          </span>
          <Link
            to="/register"
            state={location.state}
            className="btn-bubble px-4 py-1.5 rounded-full bg-[#F8FAFC]/85 dark:bg-[#040711]/75 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
          >
            Create Account
          </Link>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="you@domain.com"
                className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-2xl pl-10 pr-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Password
              </label>
              <Link to="/forgot-password" className="text-[11px] font-medium text-[#0284C7] dark:text-[#38BDF8] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Enter your password"
                className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-2xl pl-10 pr-11 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-monochrome-hatch border border-dashed border-[#0284C7] dark:border-[#38BDF8] rounded-2xl px-3.5 py-2.5"
            >
              {errorMsg}
            </div>
          )}

          {coldStartNotice && submitting && (
            <div
              role="status"
              className="text-xs text-[#0284C7] dark:text-[#38BDF8] bg-[#F8FAFC]/80 dark:bg-[#040711]/75 border border-[#0284C7]/40 dark:border-[#38BDF8]/40 rounded-2xl px-3.5 py-2.5"
            >
              Waking up the backend server on Render (cold start can take 20–45 seconds)… please wait.
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-bubble btn-bubble-cyan w-full py-3 px-5 border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <span>Sign In &amp; Continue</span>
            )}
          </button>

          {googleStatus?.configured && googleStatus.authorizationUrl && (
            <a
              href={googleStatus.authorizationUrl}
              className="btn-bubble w-full py-2.5 px-4 bg-[#F8FAFC] dark:bg-[#040711] border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-center text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Continue with Google OAuth
            </a>
          )}
        </form>

        <div className="pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D] flex justify-center">
          <Link
            to="/"
            className="btn-bubble px-4 py-1.5 bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </motion.div>
    </section>
  );
};
