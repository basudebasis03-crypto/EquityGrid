import { z } from 'zod';

export const createWatchlistSchema = z.object({
  name: z.string().trim().min(1, 'Watchlist name is required').max(80),
  description: z.string().trim().max(240).optional().nullable(),
});

export const addWatchlistItemSchema = z.object({
  symbol: z.string().trim().toUpperCase().min(1).max(20),
  exchange: z.string().trim().toUpperCase().max(20).optional(),
  notes: z.string().trim().max(240).optional().nullable(),
});

export const portfolioActionSchema = z.object({
  action: z.enum(['BUY', 'SELL', 'RESET', 'SNAPSHOT']),
  ticker: z.string().trim().toUpperCase().max(20).optional(),
  shares: z.number().positive().max(10000).optional().default(5),
  name: z.string().trim().max(80).optional(),
});
