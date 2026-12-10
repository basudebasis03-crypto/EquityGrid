import React, { createContext, useEffect, useState } from 'react';
import { CURRENCY_OPTIONS } from '../utils/currency.js';

export const ThemeCurrencyContext = createContext(null);

const THEME_STORAGE_KEY = 'equitygrid_theme_v1';
const CURRENCY_STORAGE_KEY = 'equitygrid_currency_v1';

export function ThemeCurrencyProvider({ children }) {
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [hideFlaggedRumours, setHideFlaggedRumours] = useState(false);

  const [currency, setCurrency] = useState(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && CURRENCY_OPTIONS.some((c) => c.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'USD';
  });

  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  return (
    <ThemeCurrencyContext.Provider
      value={{
        isDark,
        setIsDark,
        toggleTheme: () => setIsDark((prev) => !prev),
        currency,
        setCurrency,
        selectedTicker,
        setSelectedTicker,
        hideFlaggedRumours,
        setHideFlaggedRumours,
      }}
    >
      {children}
    </ThemeCurrencyContext.Provider>
  );
}
