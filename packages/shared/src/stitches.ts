import { z } from 'zod';

/**
 * Core US-terminology crochet stitch definitions used by both the deterministic
 * pattern validator (Phase 2) and the procedural 3D Crochet Studio (Phase 3).
 */

export const StitchCodeSchema = z.enum([
  'ch',     // Chain
  'slst',   // Slip stitch
  'mr',     // Magic ring
  'sc',     // Single crochet
  'hdc',    // Half double crochet
  'dc',     // Double crochet
  'tr',     // Treble crochet
  'inc',    // Increase (2 sc in same stitch)
  'dec',    // Decrease (sc2tog)
  'blo',    // Back loop only
  'flo',    // Front loop only
]);

export type StitchCode = z.infer<typeof StitchCodeSchema>;

export interface StitchDefinition {
  code: StitchCode;
  name: string;
  /** Number of stitches consumed from the previous row/round. */
  consumes: number;
  /** Number of stitches produced in the current row/round. */
  produces: number;
  /** Relative vertical height unit (sc = 1.0) for 3D procedural placement. */
  heightUnits: number;
  /** Whether the stitch is primarily a foundation/joining stitch. */
  isFoundation: boolean;
  /** Short beginner-friendly instruction. */
  summary: string;
}

export const STITCH_DEFINITIONS: Record<StitchCode, StitchDefinition> = {
  ch: {
    code: 'ch',
    name: 'Chain',
    consumes: 0,
    produces: 1,
    heightUnits: 0.5,
    isFoundation: true,
    summary: 'Yarn over and pull through the loop on the hook.',
  },
  slst: {
    code: 'slst',
    name: 'Slip Stitch',
    consumes: 1,
    produces: 0,
    heightUnits: 0.2,
    isFoundation: true,
    summary: 'Insert hook, yarn over, and pull directly through both loops.',
  },
  mr: {
    code: 'mr',
    name: 'Magic Ring',
    consumes: 0,
    produces: 0,
    heightUnits: 0.2,
    isFoundation: true,
    summary: 'Adjustable starting loop for crocheting tightly in the round.',
  },
  sc: {
    code: 'sc',
    name: 'Single Crochet',
    consumes: 1,
    produces: 1,
    heightUnits: 1.0,
    isFoundation: false,
    summary: 'Insert hook, yarn over, pull up a loop, yarn over, pull through two loops.',
  },
  hdc: {
    code: 'hdc',
    name: 'Half Double Crochet',
    consumes: 1,
    produces: 1,
    heightUnits: 1.5,
    isFoundation: false,
    summary: 'Yarn over, insert hook, pull up a loop, yarn over, pull through all three loops.',
  },
  dc: {
    code: 'dc',
    name: 'Double Crochet',
    consumes: 1,
    produces: 1,
    heightUnits: 2.0,
    isFoundation: false,
    summary: 'Yarn over, insert hook, pull up a loop, (yarn over, pull through two loops) twice.',
  },
  tr: {
    code: 'tr',
    name: 'Treble Crochet',
    consumes: 1,
    produces: 1,
    heightUnits: 3.0,
    isFoundation: false,
    summary: 'Yarn over twice, insert hook, pull up a loop, (yarn over, pull through two) three times.',
  },
  inc: {
    code: 'inc',
    name: 'Increase',
    consumes: 1,
    produces: 2,
    heightUnits: 1.0,
    isFoundation: false,
    summary: 'Work two single crochet stitches into the same stitch.',
  },
  dec: {
    code: 'dec',
    name: 'Decrease',
    consumes: 2,
    produces: 1,
    heightUnits: 1.0,
    isFoundation: false,
    summary: 'Crochet two stitches together (sc2tog) to narrow the fabric.',
  },
  blo: {
    code: 'blo',
    name: 'Back Loop Only',
    consumes: 1,
    produces: 1,
    heightUnits: 1.0,
    isFoundation: false,
    summary: 'Work a stitch into the back loop only to create ribbing.',
  },
  flo: {
    code: 'flo',
    name: 'Front Loop Only',
    consumes: 1,
    produces: 1,
    heightUnits: 1.0,
    isFoundation: false,
    summary: 'Work a stitch into the front loop only for decorative ridges.',
  },
};

export function getStitchDefinition(code: StitchCode): StitchDefinition {
  return STITCH_DEFINITIONS[code];
}
