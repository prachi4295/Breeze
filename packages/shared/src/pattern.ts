import { z } from 'zod';
import { StitchCodeSchema } from './stitches.js';

/**
 * Pattern DSL types and Zod schemas shared by Pattern Studio, Pattern Library,
 * 3D Crochet Studio, and backend Lambda validation.
 */

export const DifficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const ConstructionTypeSchema = z.enum(['flat', 'round', 'spiral']);
export type ConstructionType = z.infer<typeof ConstructionTypeSchema>;

export const PatternStepSchema = z.object({
  stitch: StitchCodeSchema,
  count: z.number().int().positive().max(500).default(1),
  repeatGroup: z
    .object({
      times: z.number().int().positive().max(200),
      label: z.string().max(120).optional(),
    })
    .optional(),
  note: z.string().max(240).optional(),
});

export type PatternStep = z.infer<typeof PatternStepSchema>;

export const PatternRowSchema = z.object({
  index: z.number().int().positive(),
  label: z.string().min(1).max(60),
  steps: z.array(PatternStepSchema).min(1),
  expectedStitchCount: z.number().int().nonnegative(),
  turningChain: z.number().int().nonnegative().default(0),
});

export type PatternRow = z.infer<typeof PatternRowSchema>;

export const PatternPartSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  construction: ConstructionTypeSchema,
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  rows: z.array(PatternRowSchema).min(1),
});

export type PatternPart = z.infer<typeof PatternPartSchema>;

export const CrochetPatternSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(120),
  description: z.string().max(1000).default(''),
  difficulty: DifficultySchema,
  hookSizeMm: z.number().positive().max(25),
  yarnWeight: z.enum(['lace', 'fingering', 'sport', 'dk', 'worsted', 'bulky', 'super_bulky']),
  parts: z.array(PatternPartSchema).min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  schemaVersion: z.literal(1),
});

export type CrochetPattern = z.infer<typeof CrochetPatternSchema>;

export interface RowStitchTotals {
  consumed: number;
  produced: number;
}

export function computeRowStitchTotals(
  row: PatternRow,
  stitchLookup: (code: PatternStep['stitch']) => { consumes: number; produces: number },
): RowStitchTotals {
  let consumed = 0;
  let produced = 0;

  for (const step of row.steps) {
    const def = stitchLookup(step.stitch);
    const multiplier = step.repeatGroup ? step.repeatGroup.times : 1;
    consumed += def.consumes * step.count * multiplier;
    produced += def.produces * step.count * multiplier;
  }

  return { consumed, produced };
}
