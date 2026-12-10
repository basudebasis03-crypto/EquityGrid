import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

async function getMode() {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive('news-research');
  return mode;
}

export const newsResearchRepository = {
  async findByArticleId(articleId) {
    const mode = await getMode();
    if (mode === 'dev-fallback' || (mode === 'prisma' && !getPrisma()?.newsResearch)) {
      return devFallbackStore.getNewsResearch(articleId);
    }
    if (mode !== 'prisma') return null;
    return getPrisma().newsResearch.findUnique({ where: { articleId } });
  },

  async upsertResearch(record) {
    const mode = await getMode();
    if (mode === 'dev-fallback' || (mode === 'prisma' && !getPrisma()?.newsResearch)) {
      return devFallbackStore.saveNewsResearch(record);
    }
    if (mode !== 'prisma') return record;

    return getPrisma().newsResearch.upsert({
      where: { articleId: record.articleId },
      update: {
        headline: record.headline,
        publisher: record.publisher,
        originalUrl: record.originalUrl,
        publishedAt: record.publishedAt ? new Date(record.publishedAt) : null,
        category: record.category,
        verificationNote: record.verificationNote,
        sectionsJson: record.sectionsJson,
        sourcesJson: record.sourcesJson || undefined,
      },
      create: {
        articleId: record.articleId,
        headline: record.headline,
        publisher: record.publisher,
        originalUrl: record.originalUrl,
        publishedAt: record.publishedAt ? new Date(record.publishedAt) : null,
        category: record.category,
        verificationNote: record.verificationNote,
        sectionsJson: record.sectionsJson,
        sourcesJson: record.sourcesJson || undefined,
        isAiGenerated: true,
      },
    });
  },
};
