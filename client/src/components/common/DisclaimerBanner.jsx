import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DisclaimerBanner = ({ compact = false }) => {
  if (compact) {
    return (
      <p className="text-center text-xs text-[#475569] dark:text-[#94A3B8]">
        Educational research only · Not investment advice · Hypothetical paper analysis only ·{' '}
        <Link to="/legal#disclaimer" className="text-[#0284C7] dark:text-[#38BDF8] hover:underline">
          Disclosures
        </Link>
      </p>
    );
  }

  return (
    <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
      <div className="flex items-start sm:items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Research &amp; Educational Platform:</strong>{' '}
          Not a SEBI/SEC registered investment adviser. AI analysis is informational only and never guarantees future returns.
        </span>
      </div>
      <Link
        to="/legal#disclaimer"
        className="text-[#0284C7] dark:text-[#38BDF8] font-semibold whitespace-nowrap hover:underline"
      >
        Read Full Disclaimer
      </Link>
    </div>
  );
};
