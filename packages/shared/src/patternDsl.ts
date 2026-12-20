import { z } from 'zod';
import { CORE_STITCH_DEFINITIONS, CoreStitchIdSchema, type CoreStitchId } from './crochet/stitchDefs.js';
import {
  addRound,
  addRow,
  changeColour,
  startChain,
  startMagicRing,
  type CrochetCommand,
} from './crochet/operations.js';
import type { CrochetGraph } from './crochet/graph.js';
import { YarnWeightSchema } from './materials.js';
import { DifficultySchema } from './pattern.js';

/**
 * Pattern DSL (Prompt 7) — backed by the 3A pure crochet core stitch definitions.
 * NO Three.js imports. Runs in Node and browser.
 */

const HexColourSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const DslStitchItemSchema = z.object({
  kind: z.literal('stitch'),
  stitch: CoreStitchIdSchema,
  count: z.number().int().positive().max(500),
});
export type DslStitchItem = z.infer<typeof DslStitchItemSchema>;

export const DslGroupItemSchema = z.object({
  kind: z.literal('group'),
  repeat: z.number().int().positive().max(200),
  items: z
    .array(
      z.object({
        stitch: CoreStitchIdSchema,
        count: z.number().int().positive().max(200),
      }),
    )
    .min(1),
});
export type DslGroupItem = z.infer<typeof DslGroupItemSchema>;

export const DslInstructionSchema = z.discriminatedUnion('kind', [
  DslStitchItemSchema,
  DslGroupItemSchema,
]);
export type DslInstruction = z.infer<typeof DslInstructionSchema>;

export const DslRoundSchema = z.object({
  roundNumber: z.number().int().positive(),
  label: z.string().min(1).max(32),
  colour: HexColourSchema.optional(),
  items: z.array(DslInstructionSchema).min(1),
  declaredStitchCount: z.number().int().nonnegative(),
});
export type DslRound = z.infer<typeof DslRoundSchema>;

export const DslSectionSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  construction: z.enum(['flat', 'spiral', 'joined_round']),
  assemblyNotes: z.string().max(400).optional(),
  rounds: z.array(DslRoundSchema).min(1),
});
export type DslSection = z.infer<typeof DslSectionSchema>;

export const DslMaterialSchema = z.object({
  name: z.string().min(1).max(120),
  quantity: z.number().positive(),
  unit: z.string().max(40).optional(),
  colour: HexColourSchema.optional(),
});

export const PatternDslDocumentSchema = z.object({
  version: z.literal(1),
  metadata: z.object({
    title: z.string().min(1).max(120),
    difficulty: DifficultySchema,
    finishedSize: z.string().min(1).max(80),
    gauge: z.string().min(1).max(120),
    yarnWeight: YarnWeightSchema,
    hookSizeMm: z.number().positive().max(25),
  }),
  materials: z.array(DslMaterialSchema),
  abbreviations: z.array(z.string().min(1).max(32)),
  sections: z.array(DslSectionSchema).min(1),
});
export type PatternDslDocument = z.infer<typeof PatternDslDocumentSchema>;

// --- Abbreviation mapping ---
const ABBR_TO_STITCH: Readonly<Record<string, CoreStitchId>> = {
  ch: 'chain',
  slst: 'slip_stitch',
  ss: 'slip_stitch',
  sc: 'single_crochet',
  hdc: 'half_double_crochet',
  dc: 'double_crochet',
  inc: 'increase',
  dec: 'decrease',
  mr: 'magic_ring',
};

function parseStitchToken(raw: string): { stitch: CoreStitchId; count: number } | null {
  const m = /^([a-z]+)(?:\s+(\d+))?$/i.exec(raw.trim());
  if (!m) return null;
  const abbr = (m[1] ?? '').toLowerCase();
  const stitch = ABBR_TO_STITCH[abbr];
  if (!stitch) return null;
  const count = m[2] ? Number.parseInt(m[2], 10) : 1;
  if (!Number.isFinite(count) || count <= 0) return null;
  return { stitch, count };
}

/**
 * Parses conventional crochet notation like:
 *   "R3: (sc, inc) x 6 [18]"
 *   "R1: mr 6 [6]"
 *   "R4: sc 18 [18] #D99BA6"
 */
export function parseConventionalLine(line: string): DslRound {
  const trimmed = line.trim();
  const header = /^(?:R|Round|Row)\s*(\d+)\s*:\s*(.+)$/i.exec(trimmed);
  if (!header) {
    throw new Error(`Cannot parse round header from "${line}"`);
  }
  const roundNumber = Number.parseInt(header[1] ?? '0', 10);
  let rest = (header[2] ?? '').trim();

  let colour: string | undefined;
  const colourMatch = /(#[0-9A-Fa-f]{6})\s*$/.exec(rest);
  if (colourMatch) {
    colour = colourMatch[1];
    rest = rest.slice(0, colourMatch.index).trim();
  }

  const countMatch = /[[(](\d+)[\])]\s*$/.exec(rest);
  if (!countMatch) {
    throw new Error(`Round ${roundNumber} is missing declared stitch count in [N] or (N).`);
  }
  const declaredStitchCount = Number.parseInt(countMatch[1] ?? '0', 10);
  rest = rest.slice(0, countMatch.index).trim();

  // Split top-level commas outside parentheses.
  const segments: string[] = [];
  let buf = '';
  let depth = 0;
  for (const ch of rest) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (buf.trim()) segments.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) segments.push(buf.trim());

  const items: DslInstruction[] = [];
  for (const seg of segments) {
    const groupMatch = /^\(([^)]+)\)\s*x\s*(\d+)$/i.exec(seg);
    if (groupMatch) {
      const repeat = Number.parseInt(groupMatch[2] ?? '1', 10);
      const inner = (groupMatch[1] ?? '')
        .split(',')
        .map((s) => parseStitchToken(s))
        .filter((x): x is { stitch: CoreStitchId; count: number } => x !== null);
      if (inner.length === 0) {
        throw new Error(`Invalid repeat group "${seg}" in R${roundNumber}.`);
      }
      items.push({ kind: 'group', repeat, items: inner });
    } else {
      const tok = parseStitchToken(seg);
      if (!tok) {
        throw new Error(`Unknown stitch token "${seg}" in R${roundNumber}.`);
      }
      items.push({ kind: 'stitch', stitch: tok.stitch, count: tok.count });
    }
  }

  return {
    roundNumber,
    label: `R${roundNumber}`,
    ...(colour ? { colour } : {}),
    items,
    declaredStitchCount,
  };
}

export function formatDslRound(round: DslRound): string {
  const parts = round.items.map((item) => {
    if (item.kind === 'stitch') {
      const abbr = CORE_STITCH_DEFINITIONS[item.stitch].abbreviation;
      return item.count === 1 ? abbr : `${abbr} ${item.count}`;
    }
    const inner = item.items
      .map((i) => {
        const abbr = CORE_STITCH_DEFINITIONS[i.stitch].abbreviation;
        return i.count === 1 ? abbr : `${abbr} ${i.count}`;
      })
      .join(', ');
    return `(${inner}) x ${item.repeat}`;
  });
  const colourSuffix = round.colour ? ` ${round.colour}` : '';
  return `${round.label}: ${parts.join(', ')} [${round.declaredStitchCount}]${colourSuffix}`;
}

export function formatDslSection(section: DslSection): string {
  return section.rounds.map(formatDslRound).join('\n');
}

// --- Deterministic Validator ---

export interface DslValidationError {
  code:
    | 'DECLARED_COUNT_MISMATCH'
    | 'CONSUMED_MISMATCH'
    | 'IMPOSSIBLE_DECREASE'
    | 'IMPOSSIBLE_INCREASE'
    | 'MISSING_MATERIALS'
    | 'MISSING_ASSEMBLY_NOTES'
    | 'NON_SEQUENTIAL_ROUND'
    | 'EMPTY_ROUND'
    | 'COLOUR_CONTINUITY'
    | 'IMPOSSIBLE_INSTRUCTION';
  sectionId?: string;
  roundNumber?: number;
  expected?: number;
  actual?: number;
  message: string;
}

export interface DslValidationResult {
  valid: boolean;
  errors: DslValidationError[];
  warnings: DslValidationError[];
  computedCountsBySection: Record<string, number[]>;
}

export function computeDslRoundTotals(round: DslRound): {
  consumed: number;
  produced: number;
  hasDecrease: boolean;
  hasIncrease: boolean;
  isFoundation: boolean;
} {
  let consumed = 0;
  let produced = 0;
  let hasDecrease = false;
  let hasIncrease = false;
  let hasFoundation = false;

  for (const item of round.items) {
    const mult = item.kind === 'group' ? item.repeat : 1;
    const list = item.kind === 'group' ? item.items : [{ stitch: item.stitch, count: item.count }];
    for (const entry of list) {
      const def = CORE_STITCH_DEFINITIONS[entry.stitch];
      consumed += def.loopsConsumed * entry.count * mult;
      produced += def.loopsProduced * entry.count * mult;
      if (entry.stitch === 'decrease') hasDecrease = true;
      if (entry.stitch === 'increase') hasIncrease = true;
      if (entry.stitch === 'chain' || entry.stitch === 'magic_ring') hasFoundation = true;
    }
  }

  return { consumed, produced, hasDecrease, hasIncrease, isFoundation: hasFoundation && consumed === 0 };
}

export function validateDslPattern(doc: PatternDslDocument): DslValidationResult {
  const errors: DslValidationError[] = [];
  const warnings: DslValidationError[] = [];
  const computedCountsBySection: Record<string, number[]> = {};

  if (doc.materials.length === 0) {
    errors.push({
      code: 'MISSING_MATERIALS',
      message: 'Pattern must declare at least one material (yarn, hook, etc.).',
    });
  }

  for (const section of doc.sections) {
    if (doc.sections.length > 1 && (!section.assemblyNotes || section.assemblyNotes.trim().length < 5)) {
      warnings.push({
        code: 'MISSING_ASSEMBLY_NOTES',
        sectionId: section.id,
        message: `Section "${section.name}" should include assembly notes for multi-section patterns.`,
      });
    }

    const sectionCounts: number[] = [];
    let prevProduced: number | null = null;
    let prevColour: string | undefined;

    for (let i = 0; i < section.rounds.length; i++) {
      const round = section.rounds[i]!;
      const expectedIdx = i + 1;

      if (round.roundNumber !== expectedIdx) {
        errors.push({
          code: 'NON_SEQUENTIAL_ROUND',
          sectionId: section.id,
          roundNumber: round.roundNumber,
          expected: expectedIdx,
          actual: round.roundNumber,
          message: `${section.name} ${round.label}: expected round number ${expectedIdx}, got ${round.roundNumber}.`,
        });
      }

      if (round.items.length === 0) {
        errors.push({
          code: 'EMPTY_ROUND',
          sectionId: section.id,
          roundNumber: round.roundNumber,
          message: `${section.name} ${round.label} contains no instructions.`,
        });
        continue;
      }

      const totals = computeDslRoundTotals(round);
      sectionCounts.push(totals.produced);

      if (totals.produced !== round.declaredStitchCount) {
        errors.push({
          code: 'DECLARED_COUNT_MISMATCH',
          sectionId: section.id,
          roundNumber: round.roundNumber,
          expected: round.declaredStitchCount,
          actual: totals.produced,
          message: `${section.name} ${round.label}: declared [${round.declaredStitchCount}] but instructions produce ${totals.produced}.`,
        });
      }

      if (prevProduced === null) {
        if (!totals.isFoundation) {
          errors.push({
            code: 'IMPOSSIBLE_INSTRUCTION',
            sectionId: section.id,
            roundNumber: round.roundNumber,
            message: `${section.name} ${round.label}: first round must start with a foundation stitch (ch or mr).`,
          });
        }
      } else {
        if (totals.hasDecrease && totals.consumed > prevProduced) {
          errors.push({
            code: 'IMPOSSIBLE_DECREASE',
            sectionId: section.id,
            roundNumber: round.roundNumber,
            expected: prevProduced,
            actual: totals.consumed,
            message: `${section.name} ${round.label}: impossible decrease consumes ${totals.consumed} loops, but previous round only produced ${prevProduced}.`,
          });
        } else if (totals.hasIncrease && totals.consumed > prevProduced) {
          errors.push({
            code: 'IMPOSSIBLE_INCREASE',
            sectionId: section.id,
            roundNumber: round.roundNumber,
            expected: prevProduced,
            actual: totals.consumed,
            message: `${section.name} ${round.label}: impossible increase consumes ${totals.consumed} loops, but previous round only produced ${prevProduced}.`,
          });
        } else if (totals.consumed !== prevProduced) {
          errors.push({
            code: 'CONSUMED_MISMATCH',
            sectionId: section.id,
            roundNumber: round.roundNumber,
            expected: prevProduced,
            actual: totals.consumed,
            message: `${section.name} ${round.label}: consumes ${totals.consumed} loop(s), but previous round produced ${prevProduced}.`,
          });
        }
      }

      if (round.colour && prevColour && round.colour !== prevColour) {
        warnings.push({
          code: 'COLOUR_CONTINUITY',
          sectionId: section.id,
          roundNumber: round.roundNumber,
          message: `${section.name} ${round.label}: colour changes from ${prevColour} to ${round.colour}.`,
        });
      }
      if (round.colour) prevColour = round.colour;
      prevProduced = totals.produced;
    }

    computedCountsBySection[section.id] = sectionCounts;
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    computedCountsBySection,
  };
}

// --- Compiler to 3A Simulator Commands & Graph ---

export function compileSectionToCommands(section: DslSection): CrochetCommand[] {
  const cmds: CrochetCommand[] = [];
  for (let i = 1; i < section.rounds.length; i++) {
    const round = section.rounds[i]!;
    if (section.construction === 'flat') {
      cmds.push({
        kind: 'add_row',
        stitchType: 'single_crochet',
        colour: round.colour,
      });
    } else {
      cmds.push({
        kind: 'add_round',
        stitchType: 'single_crochet',
        targetCount: round.declaredStitchCount,
        colour: round.colour,
      });
    }
  }
  return cmds;
}

export function compileSectionToGraph(section: DslSection, defaultColour = '#D99BA6'): CrochetGraph {
  const first = section.rounds[0];
  if (!first) {
    throw new Error(`Section "${section.name}" has no rounds.`);
  }
  const colour0 = first.colour ?? defaultColour;
  let graph =
    section.construction === 'flat'
      ? startChain(first.declaredStitchCount, colour0)
      : startMagicRing(
          first.declaredStitchCount,
          section.construction,
          colour0,
          {
            kind: 'sphere',
            stitchesPerRound: section.rounds.map((r) => r.declaredStitchCount),
          },
        );

  for (let i = 1; i < section.rounds.length; i++) {
    const round = section.rounds[i]!;
    graph =
      section.construction === 'flat'
        ? addRow(graph, 'single_crochet', { colour: round.colour ?? colour0 })
        : addRound(graph, 'single_crochet', {
            targetCount: round.declaredStitchCount,
            colour: round.colour ?? colour0,
          });
    if (round.colour) {
      graph = changeColour(graph, { kind: 'row', rowIndex: graph.rows.length - 1 }, round.colour);
    }
  }
  return graph;
}

// --- Golden Teddy Bear Head/Body Pattern ---

export const GOLDEN_TEDDY_BEAR_PATTERN: PatternDslDocument = {
  version: 1,
  metadata: {
    title: 'Golden Teddy Bear (Head & Body)',
    difficulty: 'beginner',
    finishedSize: '12 cm tall',
    gauge: '6 sc = 2.5 cm',
    yarnWeight: 'dk',
    hookSizeMm: 3.5,
  },
  materials: [
    { name: 'Cotton DK Yarn — Warm Rose', quantity: 50, unit: 'g', colour: '#D99BA6' },
    { name: 'Polyester Stuffing', quantity: 30, unit: 'g' },
    { name: 'Safety Eyes (8 mm)', quantity: 2, unit: 'pcs' },
  ],
  abbreviations: ['mr', 'sc', 'inc', 'dec'],
  sections: [
    {
      id: 'teddy-head',
      name: 'Head',
      construction: 'spiral',
      assemblyNotes: 'Stuff firmly before closing and sew onto the open neck edge of the Body.',
      rounds: [
        parseConventionalLine('R1: mr 6 [6] #D99BA6'),
        parseConventionalLine('R2: (inc) x 6 [12] #D99BA6'),
        parseConventionalLine('R3: (sc, inc) x 6 [18] #D99BA6'),
        parseConventionalLine('R4: (sc 2, inc) x 6 [24] #D99BA6'),
        parseConventionalLine('R5: sc 24 [24] #D99BA6'),
        parseConventionalLine('R6: sc 24 [24] #D99BA6'),
        parseConventionalLine('R7: (sc 2, dec) x 6 [18] #D99BA6'),
        parseConventionalLine('R8: (sc, dec) x 6 [12] #D99BA6'),
        parseConventionalLine('R9: (dec) x 6 [6] #D99BA6'),
      ],
    },
    {
      id: 'teddy-body',
      name: 'Body',
      construction: 'spiral',
      assemblyNotes: 'Leave a long tail for sewing cleanly to the base of the Head.',
      rounds: [
        parseConventionalLine('R1: mr 6 [6] #EBC6CC'),
        parseConventionalLine('R2: (inc) x 6 [12] #EBC6CC'),
        parseConventionalLine('R3: (sc, inc) x 6 [18] #EBC6CC'),
        parseConventionalLine('R4: sc 18 [18] #EBC6CC'),
        parseConventionalLine('R5: sc 18 [18] #EBC6CC'),
        parseConventionalLine('R6: (sc, dec) x 6 [12] #EBC6CC'),
      ],
    },
  ],
};
