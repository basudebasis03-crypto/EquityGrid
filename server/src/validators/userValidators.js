import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  country: z.string().trim().min(2).max(4).optional(),
});

export const updatePreferencesSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'JPY', 'INR']).optional(),
  defaultMarket: z.enum(['GLOBAL', 'US', 'IN', 'EU']).optional(),
  guidanceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  hideFlaggedRumours: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
});
