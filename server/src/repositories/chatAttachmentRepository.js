import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

async function getMode() {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive('attachments');
  return mode;
}

export const chatAttachmentRepository = {
  async createWithExtraction(payload) {
    const mode = await getMode();
    if (mode !== 'prisma' || !getPrisma()?.uploadedFile) {
      return devFallbackStore.saveUploadedFile(payload);
    }

    const prisma = getPrisma();
    return prisma.uploadedFile.create({
      data: {
        userId: payload.userId || null,
        sessionId: payload.sessionId || null,
        kind: payload.kind || 'DOCUMENT',
        originalName: payload.originalName,
        mimeType: payload.mimeType,
        sizeBytes: payload.sizeBytes,
        storagePath: payload.storagePath,
        sha256: payload.sha256 || null,
        ...(payload.extraction
          ? {
              extractions: {
                create: {
                  extractionType: payload.extraction.extractionType || 'TEXT',
                  pageCount: payload.extraction.pageCount ?? null,
                  sheetNamesJson: payload.extraction.sheetNamesJson || undefined,
                  tablesJson: payload.extraction.tablesJson || undefined,
                  extractedText: payload.extraction.extractedText || '',
                  ocrUsed: Boolean(payload.extraction.ocrUsed),
                  status: payload.extraction.status || 'COMPLETED',
                  errorMessage: payload.extraction.errorMessage || null,
                },
              },
            }
          : {}),
      },
      include: { extractions: true },
    });
  },

  async findByIdForUser(id, userId = null) {
    const mode = await getMode();
    if (mode !== 'prisma' || !getPrisma()?.uploadedFile) {
      return devFallbackStore.findUploadedFileById(id, userId);
    }
    const record = await getPrisma().uploadedFile.findUnique({
      where: { id },
      include: { extractions: true },
    });
    if (!record) return null;
    if (userId && record.userId && record.userId !== userId) return null;
    return record;
  },

  async findManyByIdsForUser(ids = [], userId = null) {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const results = await Promise.all(ids.map((id) => this.findByIdForUser(id, userId)));
    return results.filter(Boolean);
  },

  async deleteForUser(id, userId = null) {
    const mode = await getMode();
    if (mode !== 'prisma' || !getPrisma()?.uploadedFile) {
      return devFallbackStore.deleteUploadedFile(id, userId);
    }
    const existing = await this.findByIdForUser(id, userId);
    if (!existing) return null;
    await getPrisma().uploadedFile.delete({ where: { id: existing.id } });
    return existing;
  },
};
