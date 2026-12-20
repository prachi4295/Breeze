import { z } from 'zod';
import { YarnWeightSchema } from './materials.js';

/**
 * Shared profile and cursor-pagination schemas for GET/PUT /me and list endpoints.
 */

export const UserProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  preferredYarnWeight: YarnWeightSchema.optional(),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export type UserProfileUpdate = z.infer<typeof UserProfileUpdateSchema>;

export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().max(512).optional(),
});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
