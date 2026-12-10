import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const ComparisonChart = ({ companies = [] }) => {
  if (!companies || companies.length === 0) return null;

  const chartData = companies.map((c) => ({
    ticker: c.ticker,
    peRatio: Number(c.peRatio) || 0,
    revenueB: Number(c.revenueBillions) || 0,
    ocfB: Number(c.operatingCashFlowBillions) || 0,
  }));

  return (
    <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          Fundamental Peer Comparison (Revenue USD B vs Operating Cash Flow USD B)
        </span>
        <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
          Reference &amp; Filing Metrics
        </span>
      </div>
      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--eg-chart-grid)" />
            <XAxis dataKey="ticker" stroke="var(--eg-muted)" fontSize={11} />
            <YAxis stroke="var(--eg-muted)" fontSize={11} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--eg-card-solid)',
                borderColor: 'var(--eg-border)',
                borderRadius: '12px',
                fontSize: '12px',
                color: 'var(--eg-text)',
              }}
            />
            <Bar dataKey="revenueB" name="Revenue ($B)" fill="var(--eg-accent)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="ocfB" name="Operating Cash Flow ($B)" fill="#64748b" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
