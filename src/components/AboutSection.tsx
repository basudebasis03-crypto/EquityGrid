import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { MonochromeArchIllustration } from './MonochromeIllustrations';

interface AboutSectionProps {
  onBackToHome: () => void;
}

const PILLARS = [
  {
    num: '01',
    title: 'Filing Research',
    detail: 'Reads official quarterly company filings and exchange disclosures instead of unverified market chatter.',
  },
  {
    num: '02',
    title: 'Multi-Agent Debate',
    detail: 'Bull, Bear, and Risk agents examine every idea before the Judge writes a balanced summary.',
  },
  {
    num: '03',
    title: 'Clear Outlook Odds',
    detail: 'Shows estimated directional odds and realistic price ranges rather than vague market guesses.',
  },
  {
    num: '04',
    title: 'Strict Citations',
    detail: 'Links facts directly to clickable [1], [2] filing passages and flags unsupported claims as [UNSOURCED].',
  },
  {
    num: '05',
    title: 'Rumour Filtering',
    detail: 'Spots and hides social hype or unverified company rumours with a single toggle.',
  },
  {
    num: '06',
    title: 'Paper Risk Controls',
    detail: 'Tests sector balance and maximum drop limits using simulated trades without real money.',
  },
  {
    num: '07',
    title: 'Global Multi-Currency',
    detail: 'View live stock prices, interactive charts, and paper portfolios in USD, EUR, GBP, JPY, or INR.',
  },
  {
    num: '08',
    title: 'Research Guardrails',
    detail: 'Built strictly as an educational research tool with zero investment advice or promised returns.',
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({ onBackToHome }) => {
  return (
    <section aria-label="About EquityGrid" className="flex flex-col gap-6">
      {/* Clean Fintech Methodology Hero */}
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] mb-2">
            Transparent Stock Research
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-tight text-balance">
            Clear market intelligence built on official filings and risk discipline.
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed mt-3">
            EquityGrid replaces noisy online rumours with traceable company citations, balanced multi-agent viewpoints, and simulated risk checks designed strictly for financial learning.
          </p>
        </div>

        <div className="flex items-center justify-center lg:justify-end">
          <MonochromeArchIllustration />
        </div>
      </div>

      {/* 8-Pillar Architecture Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PILLARS.map((pillar) => (
          <article
            key={pillar.num}
            className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7]/60 dark:hover:border-[#38BDF8]/60 rounded-2xl p-5 flex flex-col gap-2.5 transition-colors"
          >
            <span className="font-pixel text-sm text-[#0284C7] dark:text-[#38BDF8]">
              {pillar.num}
            </span>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {pillar.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {pillar.detail}
            </p>
          </article>
        ))}
      </div>

      {/* Verification & Guardrail Strip + Back to Home CTA */}
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Research Guardrails
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] mt-1">
              Educational research only. Not investment advice. No promised returns. Paper trades only.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToHome}
          className="btn-bubble px-5 py-2.5 bg-[#0F172A] dark:bg-[#38BDF8] text-[#F4F7FB] dark:text-[#050914] border border-[#0F172A] dark:border-[#38BDF8] text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>
      </div>
    </section>
  );
};
