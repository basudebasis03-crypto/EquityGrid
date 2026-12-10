import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

async function getMode() {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive('watchlist');
  return mode;
}

export const watchlistRepository = {
  async listForUser(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.listWatchlists(userId);
    if (mode !== 'prisma') return [];
    return getPrisma().watchlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: {
        items: {
          orderBy: { addedAt: 'desc' },
          include: {
            stock: {
              include: { company: true },
            },
          },
        },
      },
    });
  },

  async createForUser(userId, { name, description }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.createWatchlist(userId, { name, description });
    return getPrisma().watchlist.create({
      data: { userId, name, description },
      include: { items: true },
    });
  },

  async addItem(userId, watchlistId, { symbol, exchange, notes }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.addWatchlistItem(userId, watchlistId, { symbol, exchange, notes });
    }
    const prisma = getPrisma();
    const watchlist = await prisma.watchlist.findFirst({ where: { id: watchlistId, userId } });
    if (!watchlist) return null;

    let stock = await prisma.stock.findFirst({
      where: {
        symbol: symbol.toUpperCase(),
        ...(exchange ? { exchange: exchange.toUpperCase() } : {}),
      },
    });

    if (!stock) {
      const company = await prisma.company.upsert({
        where: { ticker: symbol.toUpperCase() },
        update: {},
        create: {
          ticker: symbol.toUpperCase(),
          name: symbol.toUpperCase(),
          exchange: exchange || 'NASDAQ',
          sector: 'Equities',
          currency: exchange === 'NSE' || exchange === 'BSE' ? 'INR' : 'USD',
          summary: `Tracked security ${symbol.toUpperCase()} added via user watchlist.`,
          dataProvider: 'USER_ADDED',
        },
      });
      stock = await prisma.stock.create({
        data: {
          companyId: company.id,
          symbol: symbol.toUpperCase(),
          exchange: exchange || 'NASDAQ',
          currency: company.currency,
          dataProvider: 'USER_ADDED',
        },
      });
    }

    return prisma.watchlistItem.upsert({
      where: { watchlistId_stockId: { watchlistId: watchlist.id, stockId: stock.id } },
      update: { notes },
      create: { watchlistId: watchlist.id, stockId: stock.id, notes },
      include: { stock: { include: { company: true } } },
    });
  },

  async removeItem(userId, watchlistId, itemId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.removeWatchlistItem(userId, watchlistId, itemId);
    const prisma = getPrisma();
    const watchlist = await prisma.watchlist.findFirst({ where: { id: watchlistId, userId } });
    if (!watchlist) return false;
    const deleted = await prisma.watchlistItem.deleteMany({
      where: { id: itemId, watchlistId: watchlist.id },
    });
    return deleted.count > 0;
  },

  async deleteWatchlist(userId, watchlistId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.deleteWatchlist(userId, watchlistId);
    const deleted = await getPrisma().watchlist.deleteMany({
      where: { id: watchlistId, userId },
    });
    return deleted.count > 0;
  },

  async listPortfolioSnapshots(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.listPortfolioSnapshots(userId);
    if (mode !== 'prisma') return [];
    return getPrisma().portfolioSnapshot.findMany({
      where: { userId },
      orderBy: { snapshotDate: 'desc' },
      take: 25,
    });
  },

  async createPortfolioSnapshot(userId, snapshot) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.createPortfolioSnapshot(userId, snapshot);
    return getPrisma().portfolioSnapshot.create({
      data: {
        userId,
        name: snapshot.name || 'Hypothetical Paper Portfolio',
        cashUsd: snapshot.cashUsd,
        totalValueUsd: snapshot.totalValueUsd,
        holdingsJson: snapshot.holdingsJson,
        allocationJson: snapshot.allocationJson || null,
        maxDrawdownPct: snapshot.maxDrawdownPct ?? null,
        topSector: snapshot.topSector || null,
        topSectorPct: snapshot.topSectorPct ?? null,
        isHypothetical: true,
      },
    });
  },
};
