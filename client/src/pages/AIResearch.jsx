import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { AiResearchChat } from '../components/ai/AiResearchChat.jsx';
import { useThemeCurrency } from '../hooks/useThemeCurrency.js';

export const AIResearch = () => {
  const { selectedTicker, setSelectedTicker } = useThemeCurrency();
  const [searchParams] = useSearchParams();
  const tickerParam = searchParams.get('ticker');

  const openRequest = useMemo(() => {
    if (!tickerParam) return null;
    return { ticker: tickerParam.toUpperCase(), nonce: tickerParam.length + selectedTicker.length };
  }, [tickerParam, selectedTicker]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <AiResearchChat
        selectedTicker={selectedTicker}
        onSelectTicker={setSelectedTicker}
        openRequest={openRequest}
      />
    </motion.div>
  );
};
