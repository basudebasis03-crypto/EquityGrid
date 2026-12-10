import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { EquityGridLogo, TypewriterWordmark } from '../components/common/EquityGridLogo.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { authApi } from '../services/endpoints.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const Register = () => {
  const { register, refreshMe, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectLabel = location.state?.redirectLabel;
  const fromPath = location.state?.from || '/dashboard';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const [errorMsg, setErrorMsg] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [coldStartNotice, setColdStartNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((p) => Math.max(0, p - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  if (!loading && user && !otpStep) {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setErrorMsg('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }

    setSubmitting(true);
    setColdStartNotice(false);
    const wakeTimer = window.setTimeout(() => setColdStartNotice(true), 3500);
    try {
      const res = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });
      if (res.verificationEmailSent) {
        setOtpStep(true);
        setResendCooldown(20);
        setStatusMsg(`Verification code sent to ${trimmedEmail}. Enter the 6-digit code or continue.`);
      } else {
        navigate(fromPath, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      window.clearTimeout(wakeTimer);
      setColdStartNotice(false);
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await authApi.verifyEmail({
        email: email.trim().toLowerCase(),
        otp: otpInput.trim(),
      });
      await refreshMe();
      navigate(fromPath, { replace: true });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg(null);
    try {
      await authApi.resendVerification(email.trim().toLowerCase());
      setResendCooldown(20);
      setStatusMsg('Verification code re-sent.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <section aria-label="Create EquityGrid Account" className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10 px-2">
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
              Create your account to access verified market intelligence &amp; AI research.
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
          <Link
            to="/login"
            state={location.state}
            className="btn-bubble px-4 py-1.5 rounded-full bg-[#F8FAFC]/85 dark:bg-[#040711]/75 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
          >
            Sign In
          </Link>
          <span className="px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-[#38BDF8] text-[#F8FAFC] dark:text-[#040711] text-xs font-semibold">
            Create Account
          </span>
        </div>

        {!otpStep ? (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div>
              <label htmlFor="auth-full-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Alex Morgan"
                  className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-2xl pl-10 pr-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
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
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Min 8 chars, letters & numbers"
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
              <div role="alert" className="text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-monochrome-hatch border border-dashed border-[#0284C7] dark:border-[#38BDF8] rounded-2xl px-3.5 py-2.5">
                {errorMsg}
              </div>
            )}

            {coldStartNotice && submitting && (
              <div role="status" className="text-xs text-[#0284C7] dark:text-[#38BDF8] bg-[#F8FAFC]/80 dark:bg-[#040711]/75 border border-[#0284C7]/40 dark:border-[#38BDF8]/40 rounded-2xl px-3.5 py-2.5">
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
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Create Account &amp; Enter</span>
              )}
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              <KeyRound className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Verify Email (6-Digit Code)</span>
            </div>
            {statusMsg && <p className="text-xs text-[#0284C7] dark:text-[#38BDF8]">{statusMsg}</p>}
            {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit code"
              className="w-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-4 py-2.5 font-pixel text-sm tracking-widest"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={submitting || otpInput.length !== 6}
                className="btn-bubble btn-bubble-cyan flex-1 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Verify Email
              </button>
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={handleResend}
                className="btn-bubble px-4 py-2.5 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold cursor-pointer"
              >
                {resendCooldown > 0 ? `${resendCooldown}s` : 'Resend'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate(fromPath, { replace: true })}
              className="text-xs text-[#475569] dark:text-[#94A3B8] hover:underline cursor-pointer"
            >
              Verify later &amp; continue to workspace
            </button>
          </div>
        )}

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
