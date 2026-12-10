import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../services/endpoints.js';

export const ResetPassword = () => {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await authApi.resetPassword({ token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="flex-1 flex items-center justify-center py-8 px-2">
      <div className="eg-glass-card w-full max-w-[440px] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-[20px] p-6 sm:p-8 flex flex-col gap-5">
        <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Set New Password</h1>
        {done ? (
          <div className="flex flex-col gap-3 text-xs">
            <p className="text-[#0284C7] dark:text-[#38BDF8]">Your password has been reset successfully.</p>
            <Link to="/login" className="btn-bubble btn-bubble-cyan py-2.5 text-center font-semibold">
              Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Reset token"
              className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-2.5 text-xs"
            />
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars, letters + numbers)"
                className="w-full bg-[#F8FAFC]/90 dark:bg-[#040711]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
            <button type="submit" className="btn-bubble btn-bubble-cyan py-2.5 text-xs font-semibold cursor-pointer">
              Reset Password
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
