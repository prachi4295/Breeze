import { z } from 'zod';

/**
 * Pure data-driven crochet stitch definitions.
 * NO Three.js imports. Runs in Node and browser.
 * All dimensions are in yarn-diameter units (yd).
 */

export const CoreStitchIdSchema = z.enum([
  'chain',
  'slip_stitch',
  'single_crochet',
  'half_double_crochet',
  'double_crochet',
  'increase',
  'decrease',
  'magic_ring',
]);

export type CoreStitchId = z.infer<typeof CoreStitchIdSchema>;

export const YarnWaypointSchema = z.object({
  name: z.string().min(1),
  /** Local logical coordinates in yarn-diameter units relative to stitch origin. */
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

export type YarnWaypoint = z.infer<typeof YarnWaypointSchema>;

export interface CoreStitchDefinition {
  readonly id: CoreStitchId;
  readonly abbreviation: string;
  readonly name: string;
  /** How many loops of the previous row/round this stitch enters. */
  readonly loopsConsumed: number;
  /** How many output loops this stitch produces for the next row/round. */
  readonly loopsProduced: number;
  /** Net stitch-count delta relative to loopsConsumed (increase +1, decrease -1). */
  readonly netCountChange: number;
  /** Vertical height in yarn-diameter units. */
  readonly height: number;
  /** Horizontal width in yarn-diameter units. */
  readonly width: number;
  /** Number of yarn-overs (wraps) performed to form this stitch. */
  readonly yarnWraps: number;
  /** Ordered named waypoints describing the symbolic yarn path in local space. */
  readonly yarnPath: readonly YarnWaypoint[];
}

export const CORE_STITCH_DEFINITIONS: Readonly<Record<CoreStitchId, CoreStitchDefinition>> = {
  chain: {
    id: 'chain',
    abbreviation: 'ch',
    name: 'Chain',
    loopsConsumed: 0,
    loopsProduced: 1,
    netCountChange: 1,
    height: 1.0,
    width: 1.6,
    yarnWraps: 1,
    yarnPath: [
      { name: 'entry', x: -0.6, y: 0, z: 0 },
      { name: 'wrap', x: 0, y: 0.65, z: 0.2 },
      { name: 'pull_through', x: 0.35, y: 0.45, z: -0.1 },
      { name: 'exit', x: 0.6, y: 0, z: 0 },
    ],
  },
  slip_stitch: {
    id: 'slip_stitch',
    abbreviation: 'slst',
    name: 'Slip Stitch',
    loopsConsumed: 1,
    loopsProduced: 1,
    netCountChange: 0,
    height: 0.6,
    width: 1.4,
    yarnWraps: 1,
    yarnPath: [
      { name: 'entry', x: -0.5, y: 0, z: 0 },
      { name: 'insert', x: 0, y: -0.25, z: 0.15 },
      { name: 'wrap', x: 0.1, y: 0.35, z: 0.25 },
      { name: 'exit', x: 0.5, y: 0.1, z: 0 },
    ],
  },
  single_crochet: {
    id: 'single_crochet',
    abbreviation: 'sc',
    name: 'Single Crochet',
    loopsConsumed: 1,
    loopsProduced: 1,
    netCountChange: 0,
    height: 2.0,
    width: 1.8,
    yarnWraps: 2,
    yarnPath: [
      { name: 'entry', x: -0.6, y: 0, z: 0 },
      { name: 'insert', x: 0, y: -0.35, z: 0.2 },
      { name: 'pull_up', x: 0, y: 1.1, z: 0.3 },
      { name: 'wrap', x: 0.1, y: 1.85, z: 0.15 },
      { name: 'close_loop', x: 0.35, y: 1.75, z: -0.15 },
      { name: 'exit', x: 0.6, y: 1.9, z: 0 },
    ],
  },
  half_double_crochet: {
    id: 'half_double_crochet',
    abbreviation: 'hdc',
    name: 'Half Double Crochet',
    loopsConsumed: 1,
    loopsProduced: 1,
    netCountChange: 0,
    height: 3.0,
    width: 2.0,
    yarnWraps: 3,
    yarnPath: [
      { name: 'entry', x: -0.65, y: 0, z: 0 },
      { name: 'yarn_over', x: -0.2, y: 1.2, z: 0.25 },
      { name: 'insert', x: 0, y: -0.35, z: 0.2 },
      { name: 'pull_up', x: 0.05, y: 2.0, z: 0.3 },
      { name: 'wrap', x: 0.15, y: 2.8, z: 0.1 },
      { name: 'exit', x: 0.65, y: 2.9, z: 0 },
    ],
  },
  double_crochet: {
    id: 'double_crochet',
    abbreviation: 'dc',
    name: 'Double Crochet',
    loopsConsumed: 1,
    loopsProduced: 1,
    netCountChange: 0,
    height: 4.0,
    width: 2.1,
    yarnWraps: 4,
    yarnPath: [
      { name: 'entry', x: -0.7, y: 0, z: 0 },
      { name: 'yarn_over', x: -0.2, y: 1.4, z: 0.25 },
      { name: 'insert', x: 0, y: -0.35, z: 0.2 },
      { name: 'pull_up', x: 0, y: 1.9, z: 0.3 },
      { name: 'close_first_pair', x: 0.1, y: 2.8, z: -0.1 },
      { name: 'wrap', x: 0.15, y: 3.7, z: 0.15 },
      { name: 'close_second_pair', x: 0.4, y: 3.85, z: -0.15 },
      { name: 'exit', x: 0.7, y: 3.9, z: 0 },
    ],
  },
  increase: {
    id: 'increase',
    abbreviation: 'inc',
    name: 'Increase (2 sc in same stitch)',
    loopsConsumed: 1,
    loopsProduced: 2,
    netCountChange: 1,
    height: 2.0,
    width: 2.8,
    yarnWraps: 4,
    yarnPath: [
      { name: 'entry', x: -0.8, y: 0, z: 0 },
      { name: 'insert', x: 0, y: -0.35, z: 0.2 },
      { name: 'left_leg', x: -0.45, y: 1.6, z: 0.25 },
      { name: 'mid_bridge', x: 0, y: 1.8, z: -0.1 },
      { name: 'right_leg', x: 0.45, y: 1.6, z: 0.25 },
      { name: 'exit', x: 0.8, y: 1.9, z: 0 },
    ],
  },
  decrease: {
    id: 'decrease',
    abbreviation: 'dec',
    name: 'Decrease (sc2tog)',
    loopsConsumed: 2,
    loopsProduced: 1,
    netCountChange: -1,
    height: 2.0,
    width: 2.4,
    yarnWraps: 3,
    yarnPath: [
      { name: 'entry', x: -0.85, y: 0, z: 0 },
      { name: 'insert_left', x: -0.45, y: -0.35, z: 0.2 },
      { name: 'insert_right', x: 0.45, y: -0.35, z: 0.2 },
      { name: 'apex_wrap', x: 0, y: 1.75, z: 0.25 },
      { name: 'exit', x: 0.65, y: 1.9, z: 0 },
    ],
  },
  magic_ring: {
    id: 'magic_ring',
    abbreviation: 'mr',
    name: 'Magic Ring',
    loopsConsumed: 0,
    loopsProduced: 1,
    netCountChange: 1,
    height: 0.8,
    width: 2.0,
    yarnWraps: 2,
    yarnPath: [
      { name: 'entry', x: -0.7, y: 0, z: 0 },
      { name: 'ring_loop_a', x: 0, y: 0, z: 0.65 },
      { name: 'ring_loop_b', x: 0.65, y: 0, z: 0 },
      { name: 'ring_loop_c', x: 0, y: 0, z: -0.65 },
      { name: 'cinch', x: -0.15, y: 0.2, z: -0.15 },
      { name: 'exit', x: 0.4, y: 0.3, z: 0 },
    ],
  },
};

export function getCoreStitchDef(id: CoreStitchId): CoreStitchDefinition {
  return CORE_STITCH_DEFINITIONS[id];
}
