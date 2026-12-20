import { z } from 'zod';
import { DifficultySchema } from './pattern.js';

/**
 * Shared schemas & job state machine for async AI Design Studio jobs
 * (POST /designs, GET /designs/{id}).
 */

export const DesignJobStatusSchema = z.enum([
  'queued',
  'running',
  'completed',
  'failed',
  'blocked',
]);
export type DesignJobStatus = z.infer<typeof DesignJobStatusSchema>;

export const DesignStyleSchema = z.enum([
  'minimalist',
  'cottagecore',
  'amigurumi_kawaii',
  'boho_textured',
  'heirloom_lace',
]);
export type DesignStyle = z.infer<typeof DesignStyleSchema>;

export const DesignSizeSchema = z.enum(['tiny', 'small', 'medium', 'large']);
export type DesignSize = z.infer<typeof DesignSizeSchema>;

export const CreateDesignRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(10, 'Describe your crochet design in at least 10 characters.')
    .max(500, 'Prompt must be 500 characters or fewer.'),
  style: DesignStyleSchema,
  colourPalette: z
    .array(z.string().regex(/^#[0-9A-Fa-f]{6}$/))
    .min(1)
    .max(5),
  difficulty: DifficultySchema,
  size: DesignSizeSchema,
  ipAcknowledged: z
    .boolean()
    .refine((val) => val === true, {
      message: 'You must confirm this request does not copy another designer’s copyrighted pattern.',
    }),
});
export type CreateDesignRequest = z.infer<typeof CreateDesignRequestSchema>;

export const DesignRecordSchema = z.object({
  jobId: z.string().min(1),
  ownerSub: z.string().min(1),
  status: DesignJobStatusSchema,
  prompt: z.string(),
  style: DesignStyleSchema,
  colourPalette: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)),
  shapeDescription: z.string(),
  difficultyEstimate: DifficultySchema,
  size: DesignSizeSchema,
  aiGenerated: z.literal(true),
  imageKeys: z.array(z.string()),
  presignedImageUrls: z.array(z.string().url()).optional(),
  errorMessage: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type DesignRecord = z.infer<typeof DesignRecordSchema>;

const DESIGN_JOB_TRANSITIONS: Readonly<Record<DesignJobStatus, readonly DesignJobStatus[]>> = {
  queued: ['running', 'blocked', 'failed'],
  running: ['completed', 'blocked', 'failed'],
  completed: [],
  failed: [],
  blocked: [],
};

export function canTransitionDesignJob(from: DesignJobStatus, to: DesignJobStatus): boolean {
  return DESIGN_JOB_TRANSITIONS[from].includes(to);
}
