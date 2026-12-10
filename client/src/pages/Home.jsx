import React from 'react';
import { BarChart3, Newspaper, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { EquityGridLogo, TypewriterWordmark } from '../components/common/EquityGridLogo.jsx';
import { MonochromeHeroIllustration } from '../components/common/MonochromeIllustrations.jsx';

export const Home = () => {
  const navigate = useNavigate();

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="EquityGrid Landing"
      className="flex-1 flex flex-col items-center justify-center py-8 sm:py-14 text-center"
    >
      <div className="w-full max-w-3xl flex flex-col items-center gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <EquityGridLogo variant="hero" showWordmark={false} />
        </motion.div>

        <div className="flex flex-col items-center gap-3">
          <h1 className="font-pixel text-2xl sm:text-4xl tracking-tight text-balance">
            <TypewriterWordmark />
          </h1>
          <p className="text-base sm:text-lg text-[#475569] dark:text-[#94A3B8] max-w-2xl text-balance leading-relaxed">
            Multi-Agent Market Intelligence &amp; Verified Equity Research
          </p>
        </div>

        <div className="w-full py-2">
          <MonochromeHeroIllustration />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => navigate('/ai-research')}
            className="btn-bubble btn-bubble-cyan px-6 py-3 border text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Launch AI Research</span>
          </motion.button>

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => navigate('/research')}
            className="btn-bubble px-5 py-3 bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 backdrop-blur-sm text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
            <span>Explore Live Markets</span>
          </motion.button>

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => navigate('/news')}
            className="btn-bubble px-5 py-3 bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 backdrop-blur-sm text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Newspaper className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
            <span>Latest Market News</span>
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
};
