import { assertPersistenceReady, resolveStorageBackend } from '../config/prisma.js';
import { watchlistRepository } from '../repositories/watchlistRepository.js';
import { marketRepository } from '../repositories/marketRepository.js';
import { ApiError } from '../utils/apiError.js';

async function assertDbReady() {
  await assertPersistenceReady(
    'PostgreSQL database is required to persist watchlists and portfolio snapshots.'
  );
}

export const watchlistService = {
  async listWatchlists(userId) {
    if ((await resolveStorageBackend()) === 'unavailable') return [];
    return watchlistRepository.listForUser(userId);
  },

  async createWatchlist(userId, payload) {
    await assertDbReady();
    return watchlistRepository.createForUser(userId, payload);
  },

  async addItem(userId, watchlistId, payload) {
    await assertDbReady();
    const item = await watchlistRepository.addItem(userId, watchlistId, payload);
    if (!item) throw ApiError.notFound('Watchlist not found.');
    return item;
  },

  async removeItem(userId, watchlistId, itemId) {
    await assertDbReady();
    const removed = await watchlistRepository.removeItem(userId, watchlistId, itemId);
    if (!removed) throw ApiError.notFound('Watchlist item not found.');
    return { removed: true };
  },

  async deleteWatchlist(userId, watchlistId) {
    await assertDbReady();
    const deleted = await watchlistRepository.deleteWatchlist(userId, watchlistId);
    if (!deleted) throw ApiError.notFound('Watchlist not found.');
    return { deleted: true };
  },

  async getPortfolioOverview(userId) {
    const snapshots =
      (await resolveStorageBackend()) !== 'unavailable'
        ? await watchlistRepository.listPortfolioSnapshots(userId)
        : [];
    const stocks = await marketRepository.listStocks();
    return {
      isHypothetical: true,
      disclaimer:
        'Hypothetical paper portfolio simulation only. EquityGrid does not execute trades or connect to brokerage accounts.',
      snapshots,
      availableStocksCount: stocks.length,
    };
  },

  async savePortfolioSnapshot(userId, snapshotPayload) {
    await assertDbReady();
    return watchlistRepository.createPortfolioSnapshot(userId, snapshotPayload);
  },
};
