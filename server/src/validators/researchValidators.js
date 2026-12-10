import { z } from 'zod';

export const researchQuerySchema = z.object({
  query: z.string().trim().max(2000).optional().default(''),
  ticker: z.string().trim().toUpperCase().max(20).optional().default(''),
  comparedTickers: z.array(z.string().trim().toUpperCase().max(20)).max(4).optional().default([]),
  sessionId: z.string().trim().optional().nullable(),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional().default('BEGINNER'),
  contextFilings: z.array(z.any()).max(20).optional().default([]),
  attachmentIds: z.array(z.string().trim().max(100)).max(5).optional().default([]),
  imageBase64: z.string().max(8_000_000).optional().default(''),
  imageMimeType: z.string().max(60).optional().default('image/png'),
}).refine((v) => Boolean(v.query || v.imageBase64 || (v.attachmentIds && v.attachmentIds.length > 0)), {
  message: 'Please enter a research question or attach an image or document.',
});
