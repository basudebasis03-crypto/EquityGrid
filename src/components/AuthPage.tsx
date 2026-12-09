import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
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
import { AuthUser } from '../types';
import { EquityGridLogo, TypewriterWordmark } from './EquityGridLogo';

interface AuthPageProps {
  redirectLabel?: string;
  onAuthenticated: (user: AuthUser) => void;
  onBackToHome: () => void;
}

const DEMO_ACCOUNTS_KEY = 'equitygrid_demo_accounts_v1';

interface StoredDemoAccount {
  email: string;
  fullName: string;
  password: string;
}

function loadDemoAccounts(): Record<string, StoredDemoAccount> {
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveDemoAccount(account: StoredDemoAccount) {
  try {
    const existing = loadDemoAccounts();
    existing[account.email.toLowerCase()] = account;
    localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
}

function deriveInitials(name: string, email: string): string {
  const cleaned = name.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  const localPart = email.split('@')[0] || 'EG';
  return localPart.slice(0, 2).toUpperCase();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthPage: React.FC<AuthPageProps> = ({
  redirectLabel,
  onAuthenticated,
  onBackToHome,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Optional 6-digit Email Verification Code (OTP) state
  const [otpOpen, setOtpOpen] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleSendOtp = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const trimmedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address before requesting a verification code.');
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpOpen(true);
    setOtpInput('');
    setOtpVerified(false);
    setResendCooldown(20);
    setStatusMsg(`6-digit verification code sent to ${trimmedEmail}.`);
  };

  const handleOtpChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 6);
    setOtpInput(digitsOnly);
    setErrorMsg(null);
    if (generatedOtp && digitsOnly === generatedOtp) {
      setOtpVerified(true);
      setStatusMsg('Email verification code confirmed.');
    } else {
      setOtpVerified(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg(null);
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name to create an account.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address (for example, name@company.com).');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (otpOpen && generatedOtp && otpInput.trim() !== generatedOtp) {
      setErrorMsg('Please enter the matching 6-digit verification code or skip the code step.');
      return;
    }

    setSubmitting(true);

    window.setTimeout(() => {
      saveDemoAccount({
        email: trimmedEmail,
        fullName: trimmedName,
        password,
      });

      const authUser: AuthUser = {
        email: trimmedEmail,
        fullName: trimmedName,
        initials: deriveInitials(trimmedName, trimmedEmail),
        verifiedViaOtp: Boolean(otpOpen && otpVerified),
      };

      setSubmitting(false);
      onAuthenticated(authUser);
    }, 480);
  };

  return (
    <section
      aria-label="Create EquityGrid Account"
      className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10 px-2"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.99 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="eg-glass-card w-full max-w-[460px] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-[20px] p-6 sm:p-8 flex flex-col gap-6"
      >
        {/* Card Header: Animated Custom EquityGrid SVG Emblem + Typewriter-to-Blink Title */}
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

        {/* Create Account Header Pill */}
        <div className="flex items-center justify-center">
          <span className="px-4 py-1.5 rounded-full bg-[#F8FAFC]/85 dark:bg-[#040711]/75 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Create Account
          </span>
        </div>

        {/* Create Account Form */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="auth-full-name"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
            >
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
                placeholder="At least 6 characters"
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

          {/* Optional 6-Digit Email Verification Code (OTP) Quick-Verify Flow */}
          <div className="flex flex-col gap-2.5">
            {!otpOpen ? (
              <button
                type="button"
                onClick={handleSendOtp}
                className="btn-bubble w-full px-4 py-2 bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                <span>Send 6-Digit Email Verification Code (OTP)</span>
              </button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#0284C7]/45 dark:border-[#38BDF8]/45 rounded-2xl p-3.5 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                    {otpVerified ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    ) : (
                      <KeyRound className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    )}
                    <span>6-Digit Verification Code</span>
                  </span>

                  <div className="flex items-center gap-2">
                    {generatedOtp && (
                      <button
                        type="button"
                        onClick={() => handleOtpChange(generatedOtp)}
                        className="font-pixel text-[10px] px-2 py-0.5 rounded-full bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] border border-[#0284C7]/35 dark:border-[#38BDF8]/40 cursor-pointer"
                        title="Click to autofill demo verification code"
                      >
                        Code: {generatedOtp}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setOtpOpen(false);
                        setGeneratedOtp(null);
                        setOtpInput('');
                        setOtpVerified(false);
                        setStatusMsg(null);
                      }}
                      className="text-[11px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => handleOtpChange(e.target.value)}
                    placeholder="Enter 6-digit code"
                    aria-label="Enter 6-digit email verification code"
                    className="flex-1 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-xl px-3.5 py-2 font-pixel text-xs tracking-widest text-[#0F172A] dark:text-[#F1F5F9] placeholder:font-sans placeholder:tracking-normal placeholder:text-xs placeholder:text-[#64748B] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={resendCooldown > 0}
                    onClick={handleSendOtp}
                    className="btn-bubble px-3 py-2 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {resendCooldown > 0 ? `${resendCooldown}s` : 'Resend'}
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {statusMsg && !errorMsg && (
            <div className="text-xs text-[#0284C7] dark:text-[#38BDF8] bg-[#0284C7]/10 dark:bg-[#38BDF8]/12 border border-[#0284C7]/30 dark:border-[#38BDF8]/30 rounded-2xl px-3.5 py-2">
              {statusMsg}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-monochrome-hatch border border-dashed border-[#0284C7] dark:border-[#38BDF8] rounded-2xl px-3.5 py-2.5"
            >
              {errorMsg}
            </div>
          )}

          {/* Primary Submit Bubble Button */}
          <button
            type="submit"
            disabled={submitting}
            className="btn-bubble btn-bubble-cyan w-full py-3 px-5 border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-1"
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

        {/* Bottom Back to Home Bubble Link */}
        <div className="pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D] flex justify-center">
          <button
            type="button"
            onClick={onBackToHome}
            className="btn-bubble px-4 py-1.5 bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
};
