import { z } from 'zod';
import {
  CROCHET_GRAPH_VERSION,
  CrochetGraphSchema,
  CrochetTopologyError,
  validateGraph,
  type CrochetGraph,
} from './graph.js';

/**
 * Versioned simulator document envelope & migration utility.
 * - v1: raw CrochetGraph (version: 1)
 * - v2: envelope linking designId, patternIds, graph, materialsEstimate, progressPct, thumbnailKey
 */

export const CURRENT_SIMULATOR_DOC_VERSION = 2 as const;

export const SimulatorDocumentV2Schema = z.object({
  docVersion: z.literal(CURRENT_SIMULATOR_DOC_VERSION),
  projectId: z.string().min(1),
  designId: z.string().nullable().default(null),
  patternIds: z.array(z.string()).default([]),
  graph: CrochetGraphSchema,
  materialsEstimate: z
    .object({
      totalMeters: z.number().nonnegative(),
      totalGrams: z.number().nonnegative(),
      estimatedCostPaise: z.number().int().nonnegative(),
    })
    .nullable()
    .default(null),
  progressPct: z.number().int().min(0).max(100).default(0),
  thumbnailKey: z.string().nullable().default(null),
  storageHint: z.enum(['dynamodb_inline', 's3_object']).default('dynamodb_inline'),
  updatedAt: z.string().datetime(),
});

export type SimulatorDocumentV2 = z.infer<typeof SimulatorDocumentV2Schema>;

/** Threshold above which a simulator document JSON is stored in private S3 instead of inline DynamoDB. */
export const S3_OFFLOAD_THRESHOLD_BYTES = 300_000;

export function chooseStorageHint(doc: { graph: CrochetGraph }): 'dynamodb_inline' | 's3_object' {
  const approxBytes = JSON.stringify(doc.graph).length;
  return approxBytes > S3_OFFLOAD_THRESHOLD_BYTES ? 's3_object' : 'dynamodb_inline';
}

export function migrateSimulatorDocument(
  raw: unknown,
  fallbackProjectId = 'migrated-project',
): SimulatorDocumentV2 {
  if (typeof raw !== 'object' || raw === null) {
    throw new CrochetTopologyError('Simulator document must be a JSON object.');
  }

  const obj = raw as Record<string, unknown>;

  // Already v2
  if (obj['docVersion'] === CURRENT_SIMULATOR_DOC_VERSION) {
    const parsed = SimulatorDocumentV2Schema.safeParse(raw);
    if (!parsed.success) {
      throw new CrochetTopologyError(
        `Invalid v2 simulator document: ${parsed.error.issues.map((i) => i.message).join('; ')}`,
      );
    }
    validateGraph(parsed.data.graph);
    return parsed.data;
  }

  // Migrate v1 (bare CrochetGraph) -> v2
  if (obj['version'] === CROCHET_GRAPH_VERSION && obj['docVersion'] === undefined) {
    const graphParsed = CrochetGraphSchema.safeParse(raw);
    if (!graphParsed.success) {
      throw new CrochetTopologyError(
        `Invalid v1 CrochetGraph during migration: ${graphParsed.error.issues.map((i) => i.message).join('; ')}`,
      );
    }
    validateGraph(graphParsed.data);
    return {
      docVersion: CURRENT_SIMULATOR_DOC_VERSION,
      projectId: fallbackProjectId,
      designId: null,
      patternIds: [],
      graph: graphParsed.data,
      materialsEstimate: null,
      progressPct: 0,
      thumbnailKey: null,
      storageHint: chooseStorageHint({ graph: graphParsed.data }),
      updatedAt: new Date().toISOString(),
    };
  }

  throw new CrochetTopologyError(
    `Unsupported simulator document version: docVersion=${String(obj['docVersion'])}, version=${String(obj['version'])}.`,
  );
}
