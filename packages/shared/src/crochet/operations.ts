import { z } from 'zod';
import {
  createEmptyGraph,
  CrochetTopologyError,
  validateGraph,
  type CrochetGraph,
  type FabricMode,
  type RowMeta,
  type StitchNode,
  type TargetShapeProfile,
} from './graph.js';
import {
  CORE_STITCH_DEFINITIONS,
  CoreStitchIdSchema,
  type CoreStitchId,
} from './stitchDefs.js';

/**
 * Pure immutable operations on CrochetGraph using structural sharing.
 * Every operation returns a NEW graph and never mutates the input.
 * NO Three.js imports.
 */

const HexColourSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export type ColourScope =
  | { readonly kind: 'all' }
  | { readonly kind: 'row'; readonly rowIndex: number }
  | { readonly kind: 'node'; readonly nodeId: string };

export const CrochetCommandSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('add_row'),
    stitchType: CoreStitchIdSchema,
    turningChains: z.number().int().nonnegative().optional(),
    colour: HexColourSchema.optional(),
  }),
  z.object({
    kind: z.literal('add_round'),
    stitchType: CoreStitchIdSchema,
    targetCount: z.number().int().positive().optional(),
    colour: HexColourSchema.optional(),
  }),
  z.object({
    kind: z.literal('add_increase'),
    atIndex: z.number().int().nonnegative(),
    rowIndex: z.number().int().nonnegative().optional(),
  }),
  z.object({
    kind: z.literal('add_decrease'),
    atIndex: z.number().int().nonnegative(),
    rowIndex: z.number().int().nonnegative().optional(),
  }),
  z.object({
    kind: z.literal('change_colour'),
    scope: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('all') }),
      z.object({ kind: z.literal('row'), rowIndex: z.number().int().nonnegative() }),
      z.object({ kind: z.literal('node'), nodeId: z.string().min(1) }),
    ]),
    colour: HexColourSchema,
  }),
]);

export type CrochetCommand = z.infer<typeof CrochetCommandSchema>;

export interface CommandHistory {
  readonly baseGraph: CrochetGraph;
  readonly commands: readonly CrochetCommand[];
  readonly cursor: number;
  readonly current: CrochetGraph;
}

function allocId(counter: { value: number }, prefix: string): string {
  const id = `${prefix}_${counter.value}`;
  counter.value += 1;
  return id;
}

function makeOutputLoops(nodeId: string, count: number): string[] {
  const loops: string[] = [];
  for (let i = 0; i < count; i++) {
    loops.push(`${nodeId}_out_${i}`);
  }
  return loops;
}

function collectRowLoops(
  graph: CrochetGraph,
  row: RowMeta,
): Array<{ loopId: string; ownerId: string }> {
  const entries: Array<{ loopId: string; ownerId: string }> = [];
  for (const id of row.stitchIds) {
    const node = graph.nodes[id];
    if (!node || node.isTurningChain) continue;
    for (const loopId of node.outputLoopIds) {
      entries.push({ loopId, ownerId: node.id });
    }
  }
  return entries;
}

function getDefaultTurningChains(stitchType: CoreStitchId): number {
  if (stitchType === 'single_crochet' || stitchType === 'slip_stitch') return 1;
  if (stitchType === 'half_double_crochet') return 2;
  if (stitchType === 'double_crochet') return 3;
  return 0;
}

function assertValidHex(colour: string): void {
  if (!HexColourSchema.safeParse(colour).success) {
    throw new CrochetTopologyError(`Invalid hex colour "${colour}". Expected #RRGGBB.`);
  }
}

/**
 * Starts a flat fabric with a foundation chain of exactly N chain nodes.
 */
export function startChain(n: number, defaultColour = '#D99BA6'): CrochetGraph {
  if (!Number.isInteger(n) || n <= 0) {
    throw new CrochetTopologyError(`startChain requires a positive integer, got ${n}.`);
  }
  assertValidHex(defaultColour);

  const counter = { value: 1 };
  const nodes: Record<string, StitchNode> = {};
  const stitchIds: string[] = [];
  const def = CORE_STITCH_DEFINITIONS.chain;

  for (let i = 0; i < n; i++) {
    const id = allocId(counter, 'st');
    stitchIds.push(id);
    nodes[id] = {
      id,
      type: 'chain',
      rowOrRoundIndex: 0,
      indexInRow: i,
      positionHint: { x: i * def.width, y: 0, z: 0 },
      inputLoopIds: [],
      outputLoopIds: makeOutputLoops(id, def.loopsProduced),
      left: i > 0 ? stitchIds[i - 1]! : null,
      right: null,
      below: [],
      above: [],
      colour: defaultColour,
      completionState: 'planned',
      yarnPathRef: 'chain',
      isTurningChain: false,
    };
  }

  // Link right neighbours.
  for (let i = 0; i < stitchIds.length - 1; i++) {
    const curr = nodes[stitchIds[i]!]!;
    nodes[curr.id] = { ...curr, right: stitchIds[i + 1]! };
  }

  const graph: CrochetGraph = {
    version: 1,
    mode: 'flat',
    defaultColour,
    nodes,
    rows: [
      {
        index: 0,
        direction: 'forward',
        turningChainCount: 0,
        stitchIds,
        loopCount: n,
      },
    ],
    nextId: counter.value,
  };

  validateGraph(graph);
  return graph;
}

/**
 * Starts an in-the-round fabric (amigurumi) with a magic ring producing N initial stitches.
 * Round 0 contains a single magic_ring node; Round 1 contains N single_crochet stitches?
 * Actually, to keep round counts crystal clear for sphere profiles (e.g. 6,12,18,...),
 * startMagicRing(n) creates Round 0 with N magic-ring anchor loops or N foundation ring nodes.
 */
export function startMagicRing(
  n: number,
  mode: Extract<FabricMode, 'spiral' | 'joined_round'> = 'spiral',
  defaultColour = '#D99BA6',
  targetShape?: TargetShapeProfile,
): CrochetGraph {
  if (!Number.isInteger(n) || n <= 0) {
    throw new CrochetTopologyError(`startMagicRing requires a positive integer, got ${n}.`);
  }
  assertValidHex(defaultColour);

  const counter = { value: 1 };
  const nodes: Record<string, StitchNode> = {};
  const stitchIds: string[] = [];
  const def = CORE_STITCH_DEFINITIONS.magic_ring;
  const radius = Math.max(1.2, (n * def.width) / (Math.PI * 2));

  for (let i = 0; i < n; i++) {
    const id = allocId(counter, 'st');
    const angle = (i / n) * Math.PI * 2;
    stitchIds.push(id);
    nodes[id] = {
      id,
      type: 'magic_ring',
      rowOrRoundIndex: 0,
      indexInRow: i,
      positionHint: {
        x: Math.cos(angle) * radius,
        y: 0,
        z: Math.sin(angle) * radius,
      },
      inputLoopIds: [],
      outputLoopIds: makeOutputLoops(id, def.loopsProduced),
      left: null,
      right: null,
      below: [],
      above: [],
      colour: defaultColour,
      completionState: 'planned',
      yarnPathRef: 'magic_ring',
      isTurningChain: false,
    };
  }

  // Circular neighbour links.
  for (let i = 0; i < n; i++) {
    const curr = nodes[stitchIds[i]!]!;
    const leftId = stitchIds[(i - 1 + n) % n]!;
    const rightId = stitchIds[(i + 1) % n]!;
    nodes[curr.id] = { ...curr, left: leftId, right: rightId };
  }

  const base = createEmptyGraph(mode, defaultColour, targetShape);
  const graph: CrochetGraph = {
    ...base,
    nodes,
    rows: [
      {
        index: 0,
        direction: 'ccw',
        turningChainCount: 0,
        stitchIds,
        loopCount: n,
      },
    ],
    nextId: counter.value,
  };

  validateGraph(graph);
  return graph;
}

/**
 * Adds a flat row across the previous row's loops, with optional turning chains
 * and alternating row direction.
 */
export function addRow(
  graph: CrochetGraph,
  stitchType: CoreStitchId,
  options: { turningChains?: number; colour?: string } = {},
): CrochetGraph {
  if (graph.rows.length === 0) {
    throw new CrochetTopologyError('Cannot add a row to an empty graph. Call startChain first.');
  }
  const def = CORE_STITCH_DEFINITIONS[stitchType];
  if (def.loopsConsumed === 0) {
    throw new CrochetTopologyError(
      `Stitch type "${stitchType}" cannot be used for addRow (it consumes 0 loops).`,
    );
  }

  const colour = options.colour ?? graph.defaultColour;
  assertValidHex(colour);

  const prevRow = graph.rows[graph.rows.length - 1]!;
  const availableLoops = collectRowLoops(graph, prevRow);
  const rowIndex = prevRow.index + 1;
  const direction = prevRow.direction === 'forward' ? 'reverse' : 'forward';
  const orderedLoops = direction === 'reverse' ? [...availableLoops].reverse() : availableLoops;

  const turningChainCount = options.turningChains ?? getDefaultTurningChains(stitchType);
  const counter = { value: graph.nextId };
  const nextNodes: Record<string, StitchNode> = { ...graph.nodes };
  const stitchIds: string[] = [];

  const yPos = rowIndex * def.height;

  // Turning chains at start of flat row.
  for (let t = 0; t < turningChainCount; t++) {
    const id = allocId(counter, 'st');
    const tcDef = CORE_STITCH_DEFINITIONS.chain;
    stitchIds.push(id);
    nextNodes[id] = {
      id,
      type: 'chain',
      rowOrRoundIndex: rowIndex,
      indexInRow: stitchIds.length - 1,
      positionHint: { x: -1.5, y: (rowIndex - 1) * def.height + (t + 1) * 0.6, z: 0 },
      inputLoopIds: [],
      outputLoopIds: makeOutputLoops(id, tcDef.loopsProduced),
      left: stitchIds.length > 1 ? stitchIds[stitchIds.length - 2]! : null,
      right: null,
      below: [],
      above: [],
      colour,
      completionState: 'planned',
      yarnPathRef: 'chain',
      isTurningChain: true,
    };
  }

  // Work stitches across previous row loops.
  let loopCursor = 0;
  while (loopCursor + def.loopsConsumed <= orderedLoops.length) {
    const slice = orderedLoops.slice(loopCursor, loopCursor + def.loopsConsumed);
    loopCursor += def.loopsConsumed;

    const id = allocId(counter, 'st');
    const belowIds = Array.from(new Set(slice.map((s) => s.ownerId)));
    const xPos =
      direction === 'reverse'
        ? (orderedLoops.length - 1 - (loopCursor - def.loopsConsumed)) * def.width
        : (loopCursor - def.loopsConsumed) * def.width;

    stitchIds.push(id);
    nextNodes[id] = {
      id,
      type: stitchType,
      rowOrRoundIndex: rowIndex,
      indexInRow: stitchIds.length - 1,
      positionHint: { x: xPos, y: yPos, z: 0 },
      inputLoopIds: slice.map((s) => s.loopId),
      outputLoopIds: makeOutputLoops(id, def.loopsProduced),
      left: stitchIds.length > 1 ? stitchIds[stitchIds.length - 2]! : null,
      right: null,
      below: belowIds,
      above: [],
      colour,
      completionState: 'planned',
      yarnPathRef: stitchType,
      isTurningChain: false,
    };

    for (const parentId of belowIds) {
      const parent = nextNodes[parentId]!;
      nextNodes[parentId] = { ...parent, above: [...parent.above, id] };
    }
  }

  if (loopCursor !== orderedLoops.length) {
    throw new CrochetTopologyError(
      `Row ${rowIndex} (${stitchType}) left ${orderedLoops.length - loopCursor} unconsumed loop(s) from row ${prevRow.index}.`,
    );
  }

  for (let i = 0; i < stitchIds.length - 1; i++) {
    const curr = nextNodes[stitchIds[i]!]!;
    nextNodes[curr.id] = { ...curr, right: stitchIds[i + 1]! };
  }

  const loopCount = stitchIds.reduce(
    (sum, id) => sum + (nextNodes[id]?.isTurningChain ? 0 : nextNodes[id]!.outputLoopIds.length),
    0,
  );

  const nextGraph: CrochetGraph = {
    ...graph,
    nodes: nextNodes,
    rows: [
      ...graph.rows,
      {
        index: rowIndex,
        direction,
        turningChainCount,
        stitchIds,
        loopCount,
      },
    ],
    nextId: counter.value,
  };

  validateGraph(nextGraph);
  return nextGraph;
}

/**
 * Adds a round in spiral or joined_round mode.
 * If options.targetCount is supplied, evenly distributes increase (+1) or decrease (-1)
 * stitches to hit the exact target stitch/loop count.
 */
export function addRound(
  graph: CrochetGraph,
  stitchType: CoreStitchId,
  options: { targetCount?: number; colour?: string } = {},
): CrochetGraph {
  if (graph.rows.length === 0) {
    throw new CrochetTopologyError(
      'Cannot add a round to an empty graph. Call startMagicRing first.',
    );
  }
  const colour = options.colour ?? graph.defaultColour;
  assertValidHex(colour);

  const prevRow = graph.rows[graph.rows.length - 1]!;
  const prevLoops = collectRowLoops(graph, prevRow);
  const prevCount = prevLoops.length;
  const roundIndex = prevRow.index + 1;
  const targetCount = options.targetCount ?? prevCount;

  if (!Number.isInteger(targetCount) || targetCount <= 0) {
    throw new CrochetTopologyError(`targetCount must be a positive integer, got ${targetCount}.`);
  }

  const delta = targetCount - prevCount;
  const plan: CoreStitchId[] = [];

  if (delta === 0) {
    for (let i = 0; i < prevCount; i++) plan.push(stitchType);
  } else if (delta > 0) {
    if (delta > prevCount) {
      throw new CrochetTopologyError(
        `Cannot increase from ${prevCount} to ${targetCount} in a single round (max +${prevCount}).`,
      );
    }
    const baseRun = Math.floor(prevCount / delta);
    let remainingInc = delta;
    let remainingLoops = prevCount;
    while (remainingLoops > 0) {
      const doInc = remainingInc > 0 && remainingLoops <= remainingInc * baseRun;
      if (doInc && (remainingLoops === remainingInc || (prevCount - remainingLoops) % baseRun === 0)) {
        plan.push('increase');
        remainingInc -= 1;
        remainingLoops -= 1;
      } else {
        plan.push(stitchType);
        remainingLoops -= 1;
      }
    }
    // Guarantee exact delta in case spacing rounded unevenly.
    let currentInc = plan.filter((s) => s === 'increase').length;
    for (let i = 0; i < plan.length && currentInc < delta; i++) {
      if (plan[i] !== 'increase') {
        plan[i] = 'increase';
        currentInc += 1;
      }
    }
  } else {
    const numDec = -delta;
    if (numDec * 2 > prevCount) {
      throw new CrochetTopologyError(
        `Cannot decrease from ${prevCount} to ${targetCount} in a single round (max -${Math.floor(prevCount / 2)}).`,
      );
    }
    let remainingLoops = prevCount;
    let remainingDec = numDec;
    while (remainingLoops > 0) {
      const slotsLeft = remainingLoops - remainingDec;
      if (remainingDec > 0 && remainingLoops >= 2 && (remainingLoops === remainingDec * 2 || slotsLeft % (numDec + 1) === 0 || (prevCount - remainingLoops) % Math.max(2, Math.floor(prevCount / numDec)) === 0)) {
        plan.push('decrease');
        remainingDec -= 1;
        remainingLoops -= 2;
      } else {
        plan.push(stitchType);
        remainingLoops -= 1;
      }
    }
    // Reconcile if loop cursor didn't consume exact count.
    if (remainingDec > 0) {
      const exactPlan: CoreStitchId[] = [];
      let decLeft = numDec;
      let loopsLeft = prevCount;
      while (loopsLeft > 0) {
        if (decLeft > 0 && loopsLeft >= 2) {
          exactPlan.push('decrease');
          decLeft -= 1;
          loopsLeft -= 2;
        } else {
          exactPlan.push(stitchType);
          loopsLeft -= 1;
        }
      }
      plan.length = 0;
      plan.push(...exactPlan);
    }
  }

  const counter = { value: graph.nextId };
  const nextNodes: Record<string, StitchNode> = { ...graph.nodes };
  const stitchIds: string[] = [];
  let loopCursor = 0;

  const avgHeight = CORE_STITCH_DEFINITIONS[stitchType].height;
  const radius = Math.max(1.2, (targetCount * 1.8) / (Math.PI * 2));
  const yBase = roundIndex * avgHeight;

  for (let i = 0; i < plan.length; i++) {
    const type = plan[i]!;
    const def = CORE_STITCH_DEFINITIONS[type];
    const slice = prevLoops.slice(loopCursor, loopCursor + def.loopsConsumed);
    if (slice.length !== def.loopsConsumed) {
      throw new CrochetTopologyError(
        `Round ${roundIndex} plan ran out of input loops at stitch ${i} (${type}).`,
      );
    }
    loopCursor += def.loopsConsumed;

    const id = allocId(counter, 'st');
    const belowIds = Array.from(new Set(slice.map((s) => s.ownerId)));
    const t = i / plan.length;
    const angle = t * Math.PI * 2;
    const yPos = graph.mode === 'spiral' ? yBase + t * avgHeight * 0.6 : yBase;

    stitchIds.push(id);
    nextNodes[id] = {
      id,
      type,
      rowOrRoundIndex: roundIndex,
      indexInRow: i,
      positionHint: {
        x: Math.cos(angle) * radius,
        y: yPos,
        z: Math.sin(angle) * radius,
      },
      inputLoopIds: slice.map((s) => s.loopId),
      outputLoopIds: makeOutputLoops(id, def.loopsProduced),
      left: null,
      right: null,
      below: belowIds,
      above: [],
      colour,
      completionState: 'planned',
      yarnPathRef: type,
      isTurningChain: false,
    };

    for (const parentId of belowIds) {
      const parent = nextNodes[parentId]!;
      nextNodes[parentId] = { ...parent, above: [...parent.above, id] };
    }
  }

  for (let i = 0; i < stitchIds.length; i++) {
    const curr = nextNodes[stitchIds[i]!]!;
    const leftId = stitchIds[(i - 1 + stitchIds.length) % stitchIds.length]!;
    const rightId = stitchIds[(i + 1) % stitchIds.length]!;
    nextNodes[curr.id] = { ...curr, left: leftId, right: rightId };
  }

  const loopCount = stitchIds.reduce(
    (sum, id) => sum + nextNodes[id]!.outputLoopIds.length,
    0,
  );

  const nextGraph: CrochetGraph = {
    ...graph,
    nodes: nextNodes,
    rows: [
      ...graph.rows,
      {
        index: roundIndex,
        direction: 'ccw',
        turningChainCount: 0,
        stitchIds,
        loopCount,
      },
    ],
    nextId: counter.value,
  };

  validateGraph(nextGraph);
  return nextGraph;
}

/**
 * Builds an in-the-round graph matching a target shape profile (cylinder, sphere, cone).
 * Example sphere profile: [6, 12, 18, 24, 24, 24, 18, 12, 6].
 */
export function buildFromShapeProfile(
  profile: TargetShapeProfile,
  options: {
    mode?: Extract<FabricMode, 'spiral' | 'joined_round'>;
    stitchType?: CoreStitchId;
    colour?: string;
  } = {},
): CrochetGraph {
  const firstCount = profile.stitchesPerRound[0];
  if (!firstCount) {
    throw new CrochetTopologyError('Target shape profile must contain at least one round.');
  }
  let graph = startMagicRing(
    firstCount,
    options.mode ?? 'spiral',
    options.colour ?? '#D99BA6',
    profile,
  );
  const stitchType = options.stitchType ?? 'single_crochet';

  for (let i = 1; i < profile.stitchesPerRound.length; i++) {
    graph = addRound(graph, stitchType, {
      targetCount: profile.stitchesPerRound[i]!,
      colour: options.colour,
    });
  }

  return graph;
}

/**
 * Converts a single stitch at `atIndex` in `rowIndex` (default: latest non-foundation row)
 * into an `increase` (+1 output loop, net stitch count +1).
 */
export function addIncrease(
  graph: CrochetGraph,
  atIndex: number,
  rowIndex?: number,
): CrochetGraph {
  const targetRowIdx = rowIndex ?? graph.rows[graph.rows.length - 1]?.index;
  const rowPos = graph.rows.findIndex((r) => r.index === targetRowIdx);
  if (rowPos < 0) {
    throw new CrochetTopologyError(`Row ${targetRowIdx} not found.`);
  }
  const row = graph.rows[rowPos]!;
  const stitchId = row.stitchIds[atIndex];
  if (!stitchId) {
    throw new CrochetTopologyError(`Index ${atIndex} out of bounds in row ${row.index}.`);
  }
  const node = graph.nodes[stitchId]!;
  if (node.type !== 'single_crochet' && node.type !== 'half_double_crochet' && node.type !== 'double_crochet' && node.type !== 'slip_stitch') {
    throw new CrochetTopologyError(
      `Cannot convert stitch "${node.id}" (${node.type}) into an increase.`,
    );
  }
  if (node.above.length > 0) {
    throw new CrochetTopologyError(
      `Cannot modify stitch "${node.id}" because stitches in the next row already attach to it.`,
    );
  }

  const updatedNode: StitchNode = {
    ...node,
    type: 'increase',
    yarnPathRef: 'increase',
    outputLoopIds: makeOutputLoops(node.id, 2),
  };

  const nextNodes = { ...graph.nodes, [node.id]: updatedNode };
  const nextRows = graph.rows.map((r, idx) =>
    idx === rowPos ? { ...r, loopCount: r.loopCount + 1 } : r,
  );
  const nextGraph: CrochetGraph = { ...graph, nodes: nextNodes, rows: nextRows };
  validateGraph(nextGraph);
  return nextGraph;
}

/**
 * Merges two adjacent stitches starting at `atIndex` in `rowIndex` (default: latest row)
 * into a single `decrease` (consumes 2 loops, produces 1 loop, net stitch count -1).
 */
export function addDecrease(
  graph: CrochetGraph,
  atIndex: number,
  rowIndex?: number,
): CrochetGraph {
  const targetRowIdx = rowIndex ?? graph.rows[graph.rows.length - 1]?.index;
  const rowPos = graph.rows.findIndex((r) => r.index === targetRowIdx);
  if (rowPos < 0) {
    throw new CrochetTopologyError(`Row ${targetRowIdx} not found.`);
  }
  const row = graph.rows[rowPos]!;
  const firstId = row.stitchIds[atIndex];
  const secondId = row.stitchIds[atIndex + 1];
  if (!firstId || !secondId) {
    throw new CrochetTopologyError(
      `Cannot create decrease at index ${atIndex} in row ${row.index}: two adjacent stitches required.`,
    );
  }
  const first = graph.nodes[firstId]!;
  const second = graph.nodes[secondId]!;
  if (first.type === 'chain' || first.type === 'magic_ring' || second.type === 'chain' || second.type === 'magic_ring') {
    throw new CrochetTopologyError('Cannot decrease foundation chain or magic ring stitches.');
  }
  if (first.above.length > 0 || second.above.length > 0) {
    throw new CrochetTopologyError('Cannot decrease stitches that already have stitches above them.');
  }

  const nextNodes: Record<string, StitchNode> = { ...graph.nodes };
  delete nextNodes[secondId];

  // Clean up parent above links referencing removed second stitch.
  for (const parentId of second.below) {
    const parent = nextNodes[parentId];
    if (parent) {
      nextNodes[parentId] = {
        ...parent,
        above: Array.from(new Set(parent.above.filter((a) => a !== secondId).concat(firstId))),
      };
    }
  }

  const mergedBelow = Array.from(new Set([...first.below, ...second.below]));
  const mergedInputLoops = [...first.inputLoopIds, ...second.inputLoopIds];
  if (mergedInputLoops.length !== 2) {
    throw new CrochetTopologyError(
      `Decrease requires exactly 2 consumed input loops, got ${mergedInputLoops.length}.`,
    );
  }

  const decNode: StitchNode = {
    ...first,
    type: 'decrease',
    yarnPathRef: 'decrease',
    inputLoopIds: mergedInputLoops,
    outputLoopIds: makeOutputLoops(firstId, 1),
    below: mergedBelow,
    right: second.right,
  };
  nextNodes[firstId] = decNode;

  if (second.right && nextNodes[second.right]) {
    nextNodes[second.right] = { ...nextNodes[second.right]!, left: firstId };
  }

  const nextStitchIds = row.stitchIds.filter((id) => id !== secondId);
  nextStitchIds.forEach((id, idx) => {
    const n = nextNodes[id]!;
    if (n.indexInRow !== idx) {
      nextNodes[id] = { ...n, indexInRow: idx };
    }
  });

  const nextRows = graph.rows.map((r, idx) =>
    idx === rowPos
      ? {
          ...r,
          stitchIds: nextStitchIds,
          loopCount: nextStitchIds.reduce(
            (sum, id) =>
              sum + (nextNodes[id]!.isTurningChain ? 0 : nextNodes[id]!.outputLoopIds.length),
            0,
          ),
        }
      : r,
  );

  const nextGraph: CrochetGraph = { ...graph, nodes: nextNodes, rows: nextRows };
  validateGraph(nextGraph);
  return nextGraph;
}

/**
 * Pure colour change over `all`, a specific `row`, or a single `node`.
 */
export function changeColour(
  graph: CrochetGraph,
  scope: ColourScope,
  colour: string,
): CrochetGraph {
  assertValidHex(colour);
  const nextNodes: Record<string, StitchNode> = { ...graph.nodes };

  if (scope.kind === 'all') {
    for (const [id, node] of Object.entries(graph.nodes)) {
      nextNodes[id] = { ...node, colour };
    }
    return { ...graph, defaultColour: colour, nodes: nextNodes };
  }

  if (scope.kind === 'row') {
    const row = graph.rows.find((r) => r.index === scope.rowIndex);
    if (!row) {
      throw new CrochetTopologyError(`Row ${scope.rowIndex} not found.`);
    }
    for (const id of row.stitchIds) {
      const node = nextNodes[id];
      if (node) nextNodes[id] = { ...node, colour };
    }
    return { ...graph, nodes: nextNodes };
  }

  const node = nextNodes[scope.nodeId];
  if (!node) {
    throw new CrochetTopologyError(`Node "${scope.nodeId}" not found.`);
  }
  nextNodes[scope.nodeId] = { ...node, colour };
  return { ...graph, nodes: nextNodes };
}

/**
 * Applies a serialisable CrochetCommand to a CrochetGraph.
 */
export function executeCommand(graph: CrochetGraph, rawCommand: CrochetCommand): CrochetGraph {
  const cmd = CrochetCommandSchema.parse(rawCommand);
  switch (cmd.kind) {
    case 'add_row':
      return addRow(graph, cmd.stitchType, {
        turningChains: cmd.turningChains,
        colour: cmd.colour,
      });
    case 'add_round':
      return addRound(graph, cmd.stitchType, {
        targetCount: cmd.targetCount,
        colour: cmd.colour,
      });
    case 'add_increase':
      return addIncrease(graph, cmd.atIndex, cmd.rowIndex);
    case 'add_decrease':
      return addDecrease(graph, cmd.atIndex, cmd.rowIndex);
    case 'change_colour':
      return changeColour(graph, cmd.scope, cmd.colour);
  }
}

export function createCommandHistory(baseGraph: CrochetGraph): CommandHistory {
  validateGraph(baseGraph);
  return {
    baseGraph,
    commands: [],
    cursor: 0,
    current: baseGraph,
  };
}

export function applyCommand(history: CommandHistory, command: CrochetCommand): CommandHistory {
  const nextCurrent = executeCommand(history.current, command);
  const kept = history.commands.slice(0, history.cursor);
  return {
    baseGraph: history.baseGraph,
    commands: [...kept, command],
    cursor: kept.length + 1,
    current: nextCurrent,
  };
}

function replay(baseGraph: CrochetGraph, commands: readonly CrochetCommand[], upto: number): CrochetGraph {
  let g = baseGraph;
  for (let i = 0; i < upto; i++) {
    g = executeCommand(g, commands[i]!);
  }
  return g;
}

export function undo(history: CommandHistory): CommandHistory {
  if (history.cursor <= 0) return history;
  const nextCursor = history.cursor - 1;
  return {
    ...history,
    cursor: nextCursor,
    current: replay(history.baseGraph, history.commands, nextCursor),
  };
}

export function redo(history: CommandHistory): CommandHistory {
  if (history.cursor >= history.commands.length) return history;
  const nextCursor = history.cursor + 1;
  return {
    ...history,
    cursor: nextCursor,
    current: replay(history.baseGraph, history.commands, nextCursor),
  };
}
