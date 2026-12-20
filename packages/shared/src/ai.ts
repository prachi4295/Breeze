import { z } from 'zod';
import { YarnWeightSchema } from './materials.js';
import { ConstructionTypeSchema, CrochetPatternSchema, DifficultySchema } from './pattern.js';

/**
 * Shared schemas for AI Design Studio & AI Pattern Generator.
 * Used by both frontend and backend Lambdas (Amazon Bedrock in AWS mode).
 */

export const AiDesignRequestSchema = z.object({
  prompt: z.string().trim().min(5, 'Describe your crochet idea in at least 5 characters').max(600),
  construction: ConstructionTypeSchema.default('spiral'),
  difficulty: DifficultySchema.default('beginner'),
  yarnWeight: YarnWeightSchema.default('worsted'),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default('#D99BA6'),
});

export type AiDesignRequest = z.infer<typeof AiDesignRequestSchema>;

export const AiDesignResultSchema = z.object({
  source: z.enum(['demo_mock', 'aws_bedrock']),
  designBrief: z.string().min(1),
  colorPalette: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(1).max(6),
  pattern: CrochetPatternSchema,
  notation: z.string().min(1),
  notes: z.string(),
});

export type AiDesignResult = z.infer<typeof AiDesignResultSchema>;
