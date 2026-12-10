import React from 'react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer className="border-t border-[#CBD5E1]/80 dark:border-[#1E2E4D]/80 bg-[#F8FAFC]/75 dark:bg-[#040711]/75 backdrop-blur-xl mt-6">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
        <span>EquityGrid · Verified Market Research</span>
        <span>
          Educational research only · Not investment advice · Paper trades only ·{' '}
          <Link to="/legal#disclaimer" className="hover:text-[#0284C7] dark:hover:text-[#38BDF8] underline-offset-2 hover:underline">
            Disclosures
          </Link>
        </span>
      </div>
    </footer>
  );
};
