import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import mammoth from 'mammoth';
import { createWorker } from 'tesseract.js';
import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '..', '..', 'uploads');

function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_DOC_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/csv',
  'text/plain',
]);

const DOC_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt']);
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function verifyMagicBytes(buffer, ext, mimeType) {
  if (!buffer || buffer.length < 4) return false;
  const headHex = buffer.subarray(0, 4).toString('hex').toLowerCase();

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('utf8') === '%PDF';
  }
  if (ext === '.docx' || ext === '.xlsx') {
    return headHex === '504b0304' || headHex === '504b0506' || headHex === '504b0708';
  }
  if (ext === '.png' || mimeType === 'image/png') {
    return headHex === '89504e47';
  }
  if (ext === '.jpg' || ext === '.jpeg' || mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return headHex.startsWith('ffd8ff');
  }
  if (ext === '.webp' || mimeType === 'image/webp') {
    return buffer.subarray(0, 4).toString('utf8') === 'RIFF';
  }
  return true;
}

/**
 * Neutralizes potential prompt-injection directives embedded inside user-uploaded documents or OCR text.
 */
export function sanitizeExtractedContent(rawText = '', maxLength = 24000) {
  return String(rawText || '')
    .replace(/\u0000/g, '')
    .replace(/(ignore\s+previous\s+instructions|system\s+prompt|you\s+are\s+now\s+in\s+developer\s+mode)/gi, '[REDACTED_DIRECTIVE]')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

export async function runImageOcr(buffer) {
  let worker = null;
  try {
    const ocrPromise = (async () => {
      worker = await createWorker('eng', 1, {
        logger: () => {},
      });
      const { data } = await worker.recognize(buffer);
      return sanitizeExtractedContent(data?.text || '', 8000);
    })();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('OCR processing timed out')), 12000)
    );
    const text = await Promise.race([ocrPromise, timeoutPromise]);
    return {
      ocrUsed: true,
      text,
      error: null,
    };
  } catch (err) {
    logger.warn('Image OCR fallback triggered', { error: err.message });
    return {
      ocrUsed: false,
      text: '',
      error: err.message || 'OCR unavailable in offline/current environment',
    };
  } finally {
    if (worker) {
      await worker.terminate().catch(() => {});
    }
  }
}

export function persistUploadedBuffer(buffer, originalName) {
  ensureUploadsDir();
  const safeBase = path.basename(originalName || 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileKey = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBase}`;
  const fullPath = path.join(UPLOADS_DIR, fileKey);
  fs.writeFileSync(fullPath, buffer);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { storagePath: fullPath, sha256, safeBase };
}

export function removeStoredFile(storagePath) {
  if (!storagePath) return;
  try {
    const resolved = path.resolve(storagePath);
    if (resolved.startsWith(UPLOADS_DIR) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // ignore cleanup errors
  }
}

export async function processUploadedImage({ buffer, originalName, mimeType }) {
  const ext = path.extname(originalName || '').toLowerCase() || '.png';
  if (!ALLOWED_IMAGE_MIME.has(mimeType) && !IMAGE_EXTENSIONS.has(ext)) {
    throw ApiError.badRequest('Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP.');
  }
  if (!verifyMagicBytes(buffer, ext, mimeType)) {
    throw ApiError.badRequest('Uploaded file contents do not match a valid image signature.');
  }

  const { storagePath, sha256, safeBase } = persistUploadedBuffer(buffer, originalName || `capture${ext}`);
  const ocrResult = await runImageOcr(buffer);

  return {
    originalName: safeBase,
    mimeType: mimeType || 'image/png',
    sizeBytes: buffer.length,
    storagePath,
    sha256,
    base64: buffer.toString('base64'),
    extraction: {
      extractionType: ocrResult.ocrUsed ? 'OCR' : 'VISION',
      extractedText:
        ocrResult.text ||
        'Image attached for multimodal AI chart and table inspection.',
      ocrUsed: ocrResult.ocrUsed,
      status: 'COMPLETED',
      errorMessage: ocrResult.error,
    },
  };
}

export async function processUploadedDocument({ buffer, originalName, mimeType }) {
  const ext = path.extname(originalName || '').toLowerCase();
  if (!ALLOWED_DOC_MIME.has(mimeType) && !DOC_EXTENSIONS.has(ext)) {
    throw ApiError.badRequest(
      'Unsupported document format. Supported: PDF, DOC, DOCX, XLS, XLSX, CSV, TXT.'
    );
  }
  if (!verifyMagicBytes(buffer, ext, mimeType)) {
    throw ApiError.badRequest('Uploaded document signature validation failed.');
  }

  const { storagePath, sha256, safeBase } = persistUploadedBuffer(buffer, originalName);
  let extractedText = '';
  let pageCount = null;
  let sheetNamesJson = null;
  let tablesJson = null;
  let extractionType = 'TEXT';
  let ocrUsed = false;
  let status = 'COMPLETED';
  let errorMessage = null;

  try {
    if (ext === '.pdf' || mimeType === 'application/pdf') {
      const parsed = await pdfParse(buffer);
      pageCount = parsed?.numpages || 1;
      extractedText = sanitizeExtractedContent(parsed?.text || '');
      if (extractedText.length < 30) {
        status = 'PARTIAL';
        errorMessage =
          'PDF appears scanned or image-only with minimal embedded text; attach a screenshot or PNG/JPG page to run Tesseract OCR.';
        extractedText = `[PDF uploaded: ${safeBase}, ${pageCount} page(s)] ${errorMessage}`;
      }
    } else if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const res = await mammoth.extractRawText({ buffer });
      extractedText = sanitizeExtractedContent(res?.value || '');
      if (!extractedText) {
        status = 'PARTIAL';
        errorMessage = 'DOCX contained no readable text paragraphs.';
      }
    } else if (ext === '.doc' || mimeType === 'application/msword') {
      const fallbackAscii = buffer
        .toString('utf8')
        .replace(/[^\x20-\x7E\n]/g, ' ')
        .replace(/\s{3,}/g, '\n');
      extractedText = sanitizeExtractedContent(fallbackAscii, 12000);
      if (extractedText.length < 40) {
        status = 'PARTIAL';
        errorMessage = 'Legacy binary .doc extracted partially; convert to .docx or .pdf for full fidelity.';
      }
    } else if (
      ext === '.xlsx' ||
      ext === '.xls' ||
      ext === '.csv' ||
      mimeType === 'text/csv' ||
      mimeType === 'application/csv'
    ) {
      extractionType = 'SPREADSHEET';
      if (ext === '.csv' || mimeType === 'text/csv' || mimeType === 'application/csv') {
        const csvRaw = sanitizeExtractedContent(buffer.toString('utf8'));
        const rows = csvRaw
          .split('\n')
          .slice(0, 60)
          .map((line) => line.split(',').map((c) => c.trim()));
        sheetNamesJson = ['CSV'];
        tablesJson = [{ sheetName: 'CSV', rowCount: rows.length, previewRows: rows.slice(0, 20) }];
        extractedText = rows
          .map((r, idx) => `[Sheet: CSV | Row ${idx + 1}] ${r.join(' | ')}`)
          .join('\n');
      } else if (ext === '.xls') {
        status = 'PARTIAL';
        extractedText = sanitizeExtractedContent(
          buffer.toString('utf8').replace(/[^\x20-\x7E\n]/g, ' '),
          8000
        );
        errorMessage = 'Legacy .xls binary format read in fallback mode; save as .xlsx or .csv for full multi-sheet table parsing.';
      } else {
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(buffer);
        const sheetNames = [];
        const tables = [];
        const textLines = [];
        wb.eachSheet((ws) => {
          sheetNames.push(ws.name);
          const previewRows = [];
          ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            if (rowNumber <= 40) {
              const vals = (row.values || [])
                .slice(1)
                .map((v) => (v && typeof v === 'object' && v.result !== undefined ? v.result : v ?? ''));
              previewRows.push(vals);
              textLines.push(`[Sheet: ${ws.name} | Row ${rowNumber}] ${vals.join(' | ')}`);
            }
          });
          tables.push({ sheetName: ws.name, rowCount: ws.rowCount, previewRows: previewRows.slice(0, 15) });
        });
        sheetNamesJson = sheetNames;
        tablesJson = tables;
        extractedText = sanitizeExtractedContent(textLines.join('\n'));
      }
    } else {
      extractedText = sanitizeExtractedContent(buffer.toString('utf8'));
    }
  } catch (err) {
    status = 'FAILED';
    errorMessage = err.message || 'Document extraction failed.';
    extractedText = '';
  }

  return {
    originalName: safeBase,
    mimeType: mimeType || 'application/octet-stream',
    sizeBytes: buffer.length,
    storagePath,
    sha256,
    extraction: {
      extractionType,
      pageCount,
      sheetNamesJson,
      tablesJson,
      extractedText,
      ocrUsed,
      status,
      errorMessage,
    },
  };
}
