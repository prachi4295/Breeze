import { z } from 'zod';
import {
  CORE_STITCH_DEFINITIONS,
  CoreStitchIdSchema,
  type CoreStitchId,
} from './stitchDefs.js';

/**
 * Immutable Crochet Fabric Topology Graph.
 * Pure TypeScript — NO Three.js imports.
 */

export const CROCHET_GRAPH_VERSION = 1 as const;

export const FabricModeSchema = z.enum(['flat', 'spiral', 'joined_round']);
export type FabricMode = z.infer<typeof FabricModeSchema>;

export const CompletionStateSchema = z.enum(['planned', 'in_progress', 'completed']);
export type CompletionState = z.infer<typeof CompletionStateSchema>;

export const LogicalPositionHintSchema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});
export type LogicalPositionHint = z.infer<typeof LogicalPositionHintSchema>;

export const StitchNodeSchema = z.object({
  id: z.string().min(1),
  type: CoreStitchIdSchema,
  rowOrRoundIndex: z.number().int().nonnegative(),
  indexInRow: z.number().int().nonnegative(),
  positionHint: LogicalPositionHintSchema,
  inputLoopIds: z.array(z.string().min(1)),
  outputLoopIds: z.array(z.string().min(1)),
  left: z.string().min(1).nullable(),
  right: z.string().min(1).nullable(),
  below: z.array(z.string().min(1)),
  above: z.array(z.string().min(1)),
  colour: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  completionState: CompletionStateSchema,
  /** Reference key into CORE_STITCH_DEFINITIONS for the symbolic yarn path. */
  yarnPathRef: CoreStitchIdSchema,
  /** True for turning chain stitches added at the start of a flat row. */
  isTurningChain: z.boolean().default(false),
});

export type StitchNode = z.infer<typeof StitchNodeSchema>;

export const RowMetaSchema = z.object({
  index: z.number().int().nonnegative(),
  direction: z.enum(['forward', 'reverse', 'ccw']),
  turningChainCount: z.number().int().nonnegative(),
  stitchIds: z.array(z.string().min(1)),
  loopCount: z.number().int().nonnegative(),
});

export type RowMeta = z.infer<typeof RowMetaSchema>;

export const ShapeProfileTypeSchema = z.enum(['cylinder', 'sphere', 'cone']);
export type ShapeProfileType = z.infer<typeof ShapeProfileTypeSchema>;

export const TargetShapeProfileSchema = z.object({
  kind: ShapeProfileTypeSchema,
  stitchesPerRound: z.array(z.number().int().positive()).min(1),
});

export type TargetShapeProfile = z.infer<typeof TargetShapeProfileSchema>;

export const CrochetGraphSchema = z.object({
  version: z.literal(CROCHET_GRAPH_VERSION),
  mode: FabricModeSchema,
  defaultColour: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  nodes: z.record(z.string(), StitchNodeSchema),
  rows: z.array(RowMetaSchema),
  nextId: z.number().int().positive(),
  targetShape: TargetShapeProfileSchema.optional(),
});

export type CrochetGraph = z.infer<typeof CrochetGraphSchema>;

export class CrochetTopologyError extends Error {
  constructor(message: string) {
    super(`CrochetTopologyError: ${message}`);
    this.name = 'CrochetTopologyError';
  }
}

export function createEmptyGraph(
  mode: FabricMode,
  defaultColour = '#D99BA6',
  targetShape?: TargetShapeProfile,
): CrochetGraph {
  return {
    version: CROCHET_GRAPH_VERSION,
    mode,
    defaultColour,
    nodes: {},
    rows: [],
    nextId: 1,
    ...(targetShape ? { targetShape } : {}),
  };
}

/**
 * Validates every invariant of the CrochetGraph.
 * Throws CrochetTopologyError with a descriptive message on any violation.
 */
export function validateGraph(graph: CrochetGraph): void {
  const schemaCheck = CrochetGraphSchema.safeParse(graph);
  if (!schemaCheck.success) {
    throw new CrochetTopologyError(
      `Schema invalid: ${schemaCheck.error.issues.map((i) => i.message).join('; ')}`,
    );
  }

  // Track loops produced by each row/round index.
  const rowProducedLoops = new Map<number, Set<string>>();

  for (const row of graph.rows) {
    if (rowProducedLoops.has(row.index)) {
      throw new CrochetTopologyError(`Duplicate row/round index ${row.index}.`);
    }
    const loopsForRow = new Set<string>();
    rowProducedLoops.set(row.index, loopsForRow);

    for (const stitchId of row.stitchIds) {
      const node = graph.nodes[stitchId];
      if (!node) {
        throw new CrochetTopologyError(
          `Row ${row.index} references missing stitch node "${stitchId}".`,
        );
      }
      if (node.rowOrRoundIndex !== row.index) {
        throw new CrochetTopologyError(
          `Stitch "${node.id}" has rowOrRoundIndex=${node.rowOrRoundIndex} but lives in row ${row.index}.`,
        );
      }
      for (const outLoop of node.outputLoopIds) {
        if (loopsForRow.has(outLoop)) {
          throw new CrochetTopologyError(
            `Duplicate output loop id "${outLoop}" in row ${row.index}.`,
          );
        }
        loopsForRow.add(outLoop);
      }
    }
  }

  for (const [id, node] of Object.entries(graph.nodes)) {
    if (node.id !== id) {
      throw new CrochetTopologyError(`Node key "${id}" does not match node.id "${node.id}".`);
    }

    const def = CORE_STITCH_DEFINITIONS[node.type as CoreStitchId];
    if (node.yarnPathRef !== node.type) {
      throw new CrochetTopologyError(
        `Stitch "${node.id}" yarnPathRef "${node.yarnPathRef}" must match type "${node.type}".`,
      );
    }

    if (node.outputLoopIds.length !== def.loopsProduced) {
      throw new CrochetTopologyError(
        `Stitch "${node.id}" (${node.type}) must produce ${def.loopsProduced} loop(s), found ${node.outputLoopIds.length}.`,
      );
    }

    const isFoundation = node.type === 'chain' || node.type === 'magic_ring';
    if (!isFoundation) {
      if (node.inputLoopIds.length !== def.loopsConsumed) {
        throw new CrochetTopologyError(
          `Stitch "${node.id}" (${node.type}) must consume ${def.loopsConsumed} input loop(s), found ${node.inputLoopIds.length}.`,
        );
      }
      const prevRowLoops = rowProducedLoops.get(node.rowOrRoundIndex - 1);
      if (!prevRowLoops) {
        throw new CrochetTopologyError(
          `Stitch "${node.id}" (${node.type}) on row ${node.rowOrRoundIndex} has no previous row/round to attach to.`,
        );
      }
      for (const inLoop of node.inputLoopIds) {
        if (!prevRowLoops.has(inLoop)) {
          throw new CrochetTopologyError(
            `Stitch "${node.id}" (${node.type}) references input loop "${inLoop}" not produced by row ${node.rowOrRoundIndex - 1}.`,
          );
        }
      }
    }

    if (node.left !== null && !graph.nodes[node.left]) {
      throw new CrochetTopologyError(
        `Stitch "${node.id}" left neighbour "${node.left}" does not exist.`,
      );
    }
    if (node.right !== null && !graph.nodes[node.right]) {
      throw new CrochetTopologyError(
        `Stitch "${node.id}" right neighbour "${node.right}" does not exist.`,
      );
    }
    for (const bId of node.below) {
      if (!graph.nodes[bId]) {
        throw new CrochetTopologyError(
          `Stitch "${node.id}" below link "${bId}" does not exist.`,
        );
      }
    }
    for (const aId of node.above) {
      if (!graph.nodes[aId]) {
        throw new CrochetTopologyError(
          `Stitch "${node.id}" above link "${aId}" does not exist.`,
        );
      }
    }
  }
}

export function getRowStitchCount(graph: CrochetGraph, rowIndex: number): number {
  const row = graph.rows.find((r) => r.index === rowIndex);
  return row ? row.stitchIds.length : 0;
}

export function getRowLoopCount(graph: CrochetGraph, rowIndex: number): number {
  const row = graph.rows.find((r) => r.index === rowIndex);
  if (!row) return 0;
  return row.stitchIds.reduce(
    (sum, id) => sum + (graph.nodes[id]?.outputLoopIds.length ?? 0),
    0,
  );
}
