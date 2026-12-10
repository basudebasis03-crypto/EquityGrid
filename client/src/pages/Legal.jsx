import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const Legal = () => {
  return (
    <div className="max-w-4xl mx-auto w-full flex flex-col gap-6">
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 sm:p-8 flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" />
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            EquityGrid Legal, Regulatory &amp; Transparency Disclosures
          </h1>
        </div>

        <section id="disclaimer" className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-4 flex flex-col gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">1. Financial Disclaimer</h2>
          <p>
            EquityGrid is strictly an educational and financial research software platform. It is NOT a registered investment adviser, broker-dealer, or research analyst under SEBI (Securities and Exchange Board of India), the U.S. SEC, or any financial regulator.
          </p>
          <p>
            Nothing displayed—including multi-agent analyses, scenario probabilities, volatility cones, or hypothetical paper portfolios—constitutes individualized investment advice, a solicitation to buy or sell any security, or any guarantee of future investment performance. Before launching paid personalized advisory services in India, applicable SEBI Investment Adviser / Research Analyst registration and legal compliance reviews are mandatory.
          </p>
        </section>

        <section id="ai-notice" className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-4 flex flex-col gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">2. AI Limitations Notice</h2>
          <p>
            AI-generated research summaries and agent viewpoints are produced by large language models grounded in retrieved public filings and news metadata. Large language models can misinterpret complex accounting footnotes or omit late-breaking developments. All AI outputs are clearly labeled as AI-generated and must be cross-checked against primary filings linked in citations.
          </p>
        </section>

        <section id="sources" className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-4 flex flex-col gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">3. Data Source Attribution &amp; Licensing</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>SEC EDGAR:</strong> Public US company filings (10-K, 10-Q, 8-K, XBRL Company Facts) provided by the U.S. Securities and Exchange Commission.</li>
            <li><strong>OpenFIGI:</strong> Instrument identification metadata provided via Bloomberg OpenFIGI API.</li>
            <li><strong>FRED:</strong> Macroeconomic time series provided by the Federal Reserve Bank of St. Louis.</li>
            <li><strong>GDELT Project:</strong> Open global news index metadata (titles, source domains, URLs); full copyrighted articles are never republished.</li>
            <li><strong>NSE / BSE Disclosures:</strong> Public corporate announcements linked to official Indian exchange portals; commercial real-time quotes require direct exchange or licensed vendor agreements.</li>
          </ul>
        </section>

        <section id="privacy" className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-4 flex flex-col gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">4. Privacy Policy</h2>
          <p>
            EquityGrid collects only essential account information (name, email, hashed password, research preferences, watchlists, hypothetical portfolio snapshots, and saved research reports). Passwords are hashed with bcrypt and never stored in plain text. Sessions use HTTP-only cookies. You may delete your account at any time from your Profile page.
          </p>
        </section>

        <section id="terms" className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] pt-4 flex flex-col gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">5. Terms of Service</h2>
          <p>
            By using EquityGrid, you acknowledge that all tools are provided “as is” for educational research, that hypothetical paper portfolios do not execute real trades, and that you remain solely responsible for independent financial decisions.
          </p>
        </section>
      </div>
    </div>
  );
};
