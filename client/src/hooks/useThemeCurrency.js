import { useContext } from 'react';
import { ThemeCurrencyContext } from '../context/ThemeCurrencyContext.jsx';

export function useThemeCurrency() {
  const ctx = useContext(ThemeCurrencyContext);
  if (!ctx) throw new Error('useThemeCurrency must be used inside ThemeCurrencyProvider');
  return ctx;
}
