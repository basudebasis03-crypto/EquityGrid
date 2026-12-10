import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../services/endpoints.js';

export const VerifyEmail = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState(token ? 'Verifying your email…' : 'Enter your 6-digit verification code');
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!token) return;
    authApi
      .verifyEmail({ token })
      .then(() => {
        setVerified(true);
        setStatus('Email verified successfully.');
      })
      .catch((err) => setStatus(err.message));
  }, [token]);

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    try {
      await authApi.verifyEmail({ email, otp });
      setVerified(true);
      setStatus('Email verified successfully.');
    } catch (err) {
      setStatus(err.message);
    }
  };

  return (
    <section className="flex-1 flex items-center justify-center py-8 px-2">
      <div className="eg-glass-card w-full max-w-[440px] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-[20px] p-6 sm:p-8 flex flex-col gap-4">
        <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Email Verification</h1>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{status}</p>
        {!token && !verified && (
          <form onSubmit={handleOtpSubmit} className="flex flex-col gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Account email"
              className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit code"
              className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-2.5 font-pixel text-sm tracking-widest"
            />
            <button type="submit" className="btn-bubble btn-bubble-cyan py-2.5 text-xs font-semibold cursor-pointer">
              Confirm Code
            </button>
          </form>
        )}
        {verified && (
          <Link to="/dashboard" className="btn-bubble btn-bubble-cyan py-2.5 text-center text-xs font-semibold">
            Continue to Dashboard
          </Link>
        )}
      </div>
    </section>
  );
};
