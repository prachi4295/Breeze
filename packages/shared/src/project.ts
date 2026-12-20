import { z } from 'zod';

export const ProjectStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'paused',
  'completed',
]);

export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const CrochetProjectSchema = z.object({
  id: z.string().min(1).max(64),
  patternId: z.string().min(1).max(64),
  patternTitle: z.string().min(1).max(120),
  status: ProjectStatusSchema,
  currentPartIndex: z.number().int().nonnegative(),
  currentRowIndex: z.number().int().positive(),
  totalRows: z.number().int().positive(),
  yarnLabel: z.string().max(120).default(''),
  notes: z.string().max(1000).default(''),
  updatedAt: z.string().datetime(),
});

export type CrochetProject = z.infer<typeof CrochetProjectSchema>;
