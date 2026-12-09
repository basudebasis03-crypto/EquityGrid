import React from 'react';
import { motion } from 'motion/react';
import { MARKET_INDICES, STOCK_PROFILES } from '../data/marketData';
import { CurrencyCode } from '../types';
import { CURRENCY_MAP, convertAmount } from '../utils/currency';
import { AnimatedNumber } from './AnimatedNumber';

interface MarketPulseBarProps {
  currency: CurrencyCode;
  selectedTicker: string;
  onSelectTicker: (ticker: string) => void;
}

export const MarketPulseBar: React.FC<MarketPulseBarProps> = ({
  currency,
  selectedTicker,
  onSelectTicker,
}) => {
  const benchmarks = MARKET_INDICES.slice(0, 2);
  const topStocks = STOCK_PROFILES.slice(0, 4);
  const currCfg = CURRENCY_MAP[currency];

  const cards = [
    ...benchmarks.map((b) => ({
      id: b.id,
      label: b.symbol,
      sub: b.region === 'US' ? 'US Index' : 'India Index',
      price: convertAmount(b.value, b.baseCurrency, currency),
      prefix: currCfg.symbol,
      decimals: currCfg.decimals,
      changePct: b.changePct,
      selectable: false,
    })),
    ...topStocks.map((s) => ({
      id: s.ticker,
      label: s.ticker,
      sub: s.sector,
      price: convertAmount(s.price, s.baseCurrency, currency),
      prefix: currCfg.symbol,
      decimals: currCfg.decimals,
      changePct: s.changePct,
      selectable: true,
    })),
  ];

  return (
    <section aria-label="Market Overview Strip" className="w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {cards.map((card, i) => {
          const isPositive = card.changePct >= 0;
          const isSelected = card.selectable && selectedTicker === card.id;
          return (
            <motion.button
              key={`${card.id}-${currency}`}
              type="button"
              onClick={() => card.selectable && onSelectTicker(card.id)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: i * 0.035, ease: [0.16, 1, 0.3, 1] }}
              className={`text-left rounded-2xl p-4 border transition-colors flex flex-col gap-2 ${
                card.selectable ? 'cursor-pointer' : 'cursor-default'
              } ${
                isSelected
                  ? 'bg-[#E2E8F0]/75 dark:bg-[#111C33]/85 backdrop-blur-md border-[#0284C7] dark:border-[#38BDF8]'
                  : 'eg-glass-card border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7]/60 dark:hover:border-[#38BDF8]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {card.label}
                </span>
                <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                  {card.sub}
                </span>
              </div>

              <div className="font-pixel text-sm sm:text-base text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                <AnimatedNumber
                  value={card.price}
                  prefix={card.prefix}
                  decimals={card.decimals}
                  durationMs={360}
                />
              </div>

              <div className="flex items-center justify-between">
                <span
                  className={`font-pixel text-[10px] px-2 py-0.5 rounded-full border ${
                    isPositive
                      ? 'bg-[#0284C7]/10 dark:bg-[#38BDF8]/15 border-[#0284C7]/35 dark:border-[#38BDF8]/40 text-[#0284C7] dark:text-[#38BDF8]'
                      : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {isPositive ? '▲ +' : '▼ '}
                  {card.changePct.toFixed(2)}%
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
