import { chatAttachmentRepository } from '../repositories/chatAttachmentRepository.js';
import {
  processUploadedDocument,
  processUploadedImage,
  removeStoredFile,
} from '../services/documentService.js';
import { researchService } from '../services/researchService.js';
import { ApiError } from '../utils/apiError.js';

function formatAttachmentDto(record) {
  const ext = record.extractions?.[0] || null;
  return {
    id: record.id,
    kind: record.kind,
    originalName: record.originalName,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
    extraction: ext
      ? {
          extractionType: ext.extractionType,
          pageCount: ext.pageCount,
          sheetNames: ext.sheetNamesJson || [],
          tablesPreview: ext.tablesJson || [],
          extractedPreview: (ext.extractedText || '').slice(0, 800),
          ocrUsed: ext.ocrUsed,
          status: ext.status,
          errorMessage: ext.errorMessage,
        }
      : null,
  };
}

export const chatController = {
  async sendMessage(req, res, next) {
    try {
      const body = req.validatedBody;
      const result = await researchService.runResearch({
        userId: req.user?.id || null,
        query: body.query,
        ticker: body.ticker,
        comparedTickers: body.comparedTickers,
        sessionId: body.sessionId,
        experienceLevel: body.experienceLevel,
        contextFilings: body.contextFilings,
        attachmentIds: body.attachmentIds,
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async history(req, res, next) {
    try {
      const sessions = await researchService.listSessions(req.user.id);
      res.json({ success: true, data: { sessions } });
    } catch (err) {
      next(err);
    }
  },

  async uploadImage(req, res, next) {
    try {
      let buffer;
      let originalName;
      let mimeType;
      const kind = req.body?.kind === 'CAMERA' ? 'CAMERA' : 'IMAGE';

      if (req.file) {
        buffer = req.file.buffer;
        originalName = req.file.originalname;
        mimeType = req.file.mimetype;
      } else if (req.body?.imageBase64) {
        const cleanB64 = String(req.body.imageBase64).replace(/^data:[^;]+;base64,/, '');
        buffer = Buffer.from(cleanB64, 'base64');
        originalName = req.body.fileName || 'camera-capture.png';
        mimeType = req.body.imageMimeType || 'image/png';
      } else {
        throw ApiError.badRequest('No image file or base64 image payload provided.');
      }

      if (buffer.length > 8 * 1024 * 1024) {
        throw ApiError.badRequest('Image size exceeds the 8 MB upload limit.');
      }

      const processed = await processUploadedImage({ buffer, originalName, mimeType });
      const saved = await chatAttachmentRepository.createWithExtraction({
        userId: req.user?.id || null,
        sessionId: req.body?.sessionId || null,
        kind,
        originalName: processed.originalName,
        mimeType: processed.mimeType,
        sizeBytes: processed.sizeBytes,
        storagePath: processed.storagePath,
        sha256: processed.sha256,
        extraction: processed.extraction,
      });

      res.status(201).json({
        success: true,
        data: {
          attachment: formatAttachmentDto(saved),
          imageBase64: processed.base64,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async uploadDocument(req, res, next) {
    try {
      const file = req.file;
      if (!file) {
        throw ApiError.badRequest('Please select a document file (PDF, DOC, DOCX, XLS, XLSX, CSV, TXT).');
      }
      if (file.size > 12 * 1024 * 1024) {
        throw ApiError.badRequest('Document size exceeds the 12 MB upload limit.');
      }

      const processed = await processUploadedDocument({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
      });

      const saved = await chatAttachmentRepository.createWithExtraction({
        userId: req.user?.id || null,
        sessionId: req.body?.sessionId || null,
        kind: 'DOCUMENT',
        originalName: processed.originalName,
        mimeType: processed.mimeType,
        sizeBytes: processed.sizeBytes,
        storagePath: processed.storagePath,
        sha256: processed.sha256,
        extraction: processed.extraction,
      });

      if (processed.extraction.status === 'FAILED') {
        return res.status(422).json({
          success: false,
          error: {
            code: 'DOCUMENT_EXTRACTION_FAILED',
            message: processed.extraction.errorMessage || 'Unable to extract text from document.',
          },
          data: { attachment: formatAttachmentDto(saved) },
        });
      }

      res.status(201).json({
        success: true,
        data: { attachment: formatAttachmentDto(saved) },
      });
    } catch (err) {
      next(err);
    }
  },

  async analyzeImage(req, res, next) {
    try {
      const { attachmentId, imageBase64, imageMimeType, query, ticker, experienceLevel } = req.body || {};
      let resolvedB64 = imageBase64 || '';
      let resolvedMime = imageMimeType || 'image/png';
      const ids = [];

      if (attachmentId) {
        const rec = await chatAttachmentRepository.findByIdForUser(attachmentId, req.user?.id || null);
        if (!rec) throw ApiError.notFound('Attachment not found.');
        ids.push(rec.id);
        if (!resolvedB64 && rec.storagePath) {
          const fs = await import('node:fs');
          if (fs.existsSync(rec.storagePath)) {
            resolvedB64 = fs.readFileSync(rec.storagePath).toString('base64');
            resolvedMime = rec.mimeType;
          }
        }
      }

      const result = await researchService.runResearch({
        userId: req.user?.id || null,
        query: query || 'Analyze the uploaded financial chart or table image accurately.',
        ticker: ticker || '',
        experienceLevel: experienceLevel || 'BEGINNER',
        attachmentIds: ids,
        imageBase64: resolvedB64,
        imageMimeType: resolvedMime,
      });

      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async deleteAttachment(req, res, next) {
    try {
      const removed = await chatAttachmentRepository.deleteForUser(
        req.params.id,
        req.user?.id || null
      );
      if (!removed) throw ApiError.notFound('Attachment not found.');
      removeStoredFile(removed.storagePath);
      res.json({ success: true, data: { deleted: true, id: removed.id } });
    } catch (err) {
      next(err);
    }
  },
};
