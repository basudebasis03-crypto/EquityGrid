import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { LatestNewsSection } from '../components/news/LatestNewsSection.jsx';
import { useThemeCurrency } from '../hooks/useThemeCurrency.js';

export const News = () => {
  const { hideFlaggedRumours, setHideFlaggedRumours, setSelectedTicker } = useThemeCurrency();
  const navigate = useNavigate();

  const handleInspectStock = (ticker) => {
    setSelectedTicker(ticker);
    navigate(`/research?ticker=${encodeURIComponent(ticker)}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
      <LatestNewsSection
        hideFlagged={hideFlaggedRumours}
        onToggleHideFlagged={() => setHideFlaggedRumours((v) => !v)}
        onInspectStock={handleInspectStock}
      />
    </motion.div>
  );
};
