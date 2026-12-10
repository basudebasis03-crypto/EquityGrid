import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

async function getMode() {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive('news');
  return mode;
}

export const newsRepository = {
  async saveArticleForUser(userId, articlePayload) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.saveNewsArticle(userId, articlePayload);
    if (mode !== 'prisma') return null;
    const prisma = getPrisma();

    let article = await prisma.newsArticle.findUnique({ where: { id: articlePayload.id } });
    if (!article) {
      const source = await prisma.newsSource.upsert({
        where: { slug: 'equitygrid-saved-external' },
        update: {},
        create: {
          slug: 'equitygrid-saved-external',
          name: articlePayload.source || 'External Financial Publisher',
          market: articlePayload.market || 'GLOBAL',
          reliabilityTier: 'OPEN_AGGREGATOR',
        },
      });
      article = await prisma.newsArticle.create({
        data: {
          id: articlePayload.id,
          newsSourceId: source.id,
          ticker: articlePayload.ticker || 'MARKET',
          sector: articlePayload.sector || 'Markets',
          market: articlePayload.market || 'GLOBAL',
          category: articlePayload.category || 'MARKET',
          headline: articlePayload.headline,
          summary: articlePayload.summary || articlePayload.headline,
          aiSummary: articlePayload.aiSummary || null,
          isAiSummary: Boolean(articlePayload.isAiSummary),
          originalUrl: articlePayload.originalUrl || 'https://www.sec.gov',
          publishedAt: articlePayload.publishedAt ? new Date(articlePayload.publishedAt) : new Date(),
          verificationStatus: articlePayload.verificationStatus || 'CORROBORATED_NEWS',
          contentHash: articlePayload.contentHash || `${articlePayload.id}-${Date.now()}`,
        },
      });
    }

    return prisma.savedArticle.upsert({
      where: { userId_articleId: { userId, articleId: article.id } },
      update: { notes: articlePayload.notes || null },
      create: { userId, articleId: article.id, notes: articlePayload.notes || null },
      include: { article: true },
    });
  },

  async listSavedForUser(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.listSavedNews(userId);
    if (mode !== 'prisma') return [];
    return getPrisma().savedArticle.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { article: true },
    });
  },

  async removeSavedForUser(userId, articleId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.removeSavedNews(userId, articleId);
    if (mode !== 'prisma') return false;
    const res = await getPrisma().savedArticle.deleteMany({
      where: { userId, articleId },
    });
    return res.count > 0;
  },
};
