import React, { useState } from 'react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EquityGridLogo } from '../components/common/EquityGridLogo.jsx';
import { authApi } from '../services/endpoints.js';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setStatus(null);
    setBusy(true);
    try {
      await authApi.forgotPassword(email.trim().toLowerCase());
      setStatus('If an account exists for that email, password reset instructions have been issued.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex-1 flex flex-col items-center justify-center py-8 px-2">
      <div className="eg-glass-card w-full max-w-[440px] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-[20px] p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-col items-center text-center gap-2">
          <EquityGridLogo variant="hero" showWordmark={false} />
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Reset Password</h1>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Enter your account email address to request a password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          {status && <p className="text-xs text-[#0284C7] dark:text-[#38BDF8]">{status}</p>}
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="btn-bubble btn-bubble-cyan py-2.5 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Send Reset Instructions</span>
          </button>
        </form>

        <div className="pt-2 border-t border-[#CBD5E1] dark:border-[#1E2E4D] flex justify-center">
          <Link to="/login" className="text-xs text-[#475569] dark:text-[#94A3B8] inline-flex items-center gap-1 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
