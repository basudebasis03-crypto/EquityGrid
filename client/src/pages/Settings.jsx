import React, { useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useThemeCurrency } from '../hooks/useThemeCurrency.js';
import { CURRENCY_OPTIONS } from '../utils/currency.js';

export const Settings = () => {
  const { user, updatePreferences } = useAuth();
  const { isDark, setIsDark, currency, setCurrency, hideFlaggedRumours, setHideFlaggedRumours } =
    useThemeCurrency();

  const [defaultMarket, setDefaultMarket] = useState(user?.preferences?.defaultMarket || 'GLOBAL');
  const [guidanceLevel, setGuidanceLevel] = useState(user?.preferences?.guidanceLevel || 'BEGINNER');
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications ?? true
  );
  const [status, setStatus] = useState(null);

  const handleSave = async () => {
    setStatus(null);
    try {
      await updatePreferences({
        theme: isDark ? 'dark' : 'light',
        currency,
        defaultMarket,
        guidanceLevel,
        hideFlaggedRumours,
        emailNotifications,
      });
      setStatus('Preferences saved to your account.');
    } catch (err) {
      setStatus(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Workspace Settings</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold">Display Theme</label>
            <select
              value={isDark ? 'dark' : 'light'}
              onChange={(e) => setIsDark(e.target.value === 'dark')}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-sm"
            >
              <option value="dark">Dark Quant Mode</option>
              <option value="light">Light Monochrome Mode</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-semibold">Display Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-sm"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-semibold">Default Market Focus</label>
            <select
              value={defaultMarket}
              onChange={(e) => setDefaultMarket(e.target.value)}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-sm"
            >
              <option value="GLOBAL">Global (US, India &amp; EU)</option>
              <option value="US">United States (NASDAQ / NYSE)</option>
              <option value="IN">India (NSE / BSE)</option>
              <option value="EU">Europe (XETRA)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-semibold">Researcher Guidance Level</label>
            <select
              value={guidanceLevel}
              onChange={(e) => setGuidanceLevel(e.target.value)}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-sm"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={hideFlaggedRumours}
            onChange={(e) => setHideFlaggedRumours(e.target.checked)}
          />
          <span>Hide flagged unverified rumours by default in News feed</span>
        </label>

        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
          />
          <span>Receive account security and filing digest notifications (when email provider configured)</span>
        </label>

        {status && <p className="text-xs text-[#0284C7] dark:text-[#38BDF8]">{status}</p>}

        <button
          type="button"
          onClick={handleSave}
          className="btn-bubble btn-bubble-cyan self-start px-5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Save Preferences</span>
        </button>
      </div>

      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
        <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">Plan &amp; Quota Readiness</h2>
        <p>
          Current Tier: <strong className="text-[#0284C7] dark:text-[#38BDF8]">{user?.subscriptionTier || 'FREE'}</strong> · Monthly AI Research Allowance: {user?.monthlyAiLimit ?? 50} runs.
        </p>
        <p>
          Billing integration is intentionally inactive in this build; subscription schema fields are prepared for future commercial licensing and payment processor integration.
        </p>
      </div>
    </div>
  );
};
