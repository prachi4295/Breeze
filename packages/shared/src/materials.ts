import { z } from 'zod';
import { createMoney, multiplyMoney, type Money } from './money.js';

/**
 * Pure deterministic material & cost estimation engine.
 * All monetary amounts are integer minor units (paise), currency INR.
 */

export const YarnWeightSchema = z.enum([
  'lace',
  'fingering',
  'sport',
  'dk',
  'worsted',
  'bulky',
  'super_bulky',
]);

export type YarnWeight = z.infer<typeof YarnWeightSchema>;

export interface YarnWeightSpec {
  code: YarnWeight;
  label: string;
  recommendedHookMinMm: number;
  recommendedHookMaxMm: number;
  /** Approximate yarn length consumed per single crochet stitch (cm). */
  cmPerSingleCrochet: number;
  /** Typical meters per 100g skein. */
  typicalMetersPerSkein: number;
}

export const YARN_WEIGHT_SPECS: Record<YarnWeight, YarnWeightSpec> = {
  lace: {
    code: 'lace',
    label: 'Lace (0)',
    recommendedHookMinMm: 1.5,
    recommendedHookMaxMm: 2.25,
    cmPerSingleCrochet: 2.2,
    typicalMetersPerSkein: 600,
  },
  fingering: {
    code: 'fingering',
    label: 'Fingering (1)',
    recommendedHookMinMm: 2.25,
    recommendedHookMaxMm: 3.5,
    cmPerSingleCrochet: 2.8,
    typicalMetersPerSkein: 400,
  },
  sport: {
    code: 'sport',
    label: 'Sport (2)',
    recommendedHookMinMm: 3.5,
    recommendedHookMaxMm: 4.5,
    cmPerSingleCrochet: 3.4,
    typicalMetersPerSkein: 300,
  },
  dk: {
    code: 'dk',
    label: 'DK (3)',
    recommendedHookMinMm: 4.0,
    recommendedHookMaxMm: 5.0,
    cmPerSingleCrochet: 4.0,
    typicalMetersPerSkein: 240,
  },
  worsted: {
    code: 'worsted',
    label: 'Worsted (4)',
    recommendedHookMinMm: 5.0,
    recommendedHookMaxMm: 6.0,
    cmPerSingleCrochet: 4.8,
    typicalMetersPerSkein: 180,
  },
  bulky: {
    code: 'bulky',
    label: 'Bulky (5)',
    recommendedHookMinMm: 6.5,
    recommendedHookMaxMm: 8.0,
    cmPerSingleCrochet: 6.2,
    typicalMetersPerSkein: 120,
  },
  super_bulky: {
    code: 'super_bulky',
    label: 'Super Bulky (6)',
    recommendedHookMinMm: 9.0,
    recommendedHookMaxMm: 12.0,
    cmPerSingleCrochet: 8.5,
    typicalMetersPerSkein: 75,
  },
};

export const MaterialEstimateInputSchema = z.object({
  yarnWeight: YarnWeightSchema,
  totalStitches: z.number().int().positive().max(1_000_000),
  metersPerSkein: z.number().positive().max(5_000),
  gramsPerSkein: z.number().positive().max(1_000).default(100),
  bufferPercent: z.number().int().min(0).max(50).default(10),
  pricePerSkeinPaise: z.number().int().nonnegative().safe(),
});

export type MaterialEstimateInput = z.infer<typeof MaterialEstimateInputSchema>;

export interface ColourYarnBreakdown {
  colourLabel: string;
  hex: string;
  sharePercent: number;
  meters: number;
  grams: number;
}

export interface MaterialEstimate {
  baseMeters: number;
  bufferMeters: number;
  totalMeters: number;
  totalGrams: number;
  skeinsNeeded: number;
  estimatedCost: Money;
  recommendedHookRange: string;
  notions: string[];
}

export function estimateMaterials(raw: MaterialEstimateInput): MaterialEstimate {
  const input = MaterialEstimateInputSchema.parse(raw);
  const spec = YARN_WEIGHT_SPECS[input.yarnWeight];

  const baseMeters = Math.ceil((input.totalStitches * spec.cmPerSingleCrochet) / 100);
  const bufferMeters = Math.ceil((baseMeters * input.bufferPercent) / 100);
  const totalMeters = baseMeters + bufferMeters;
  const totalGrams = Math.ceil((totalMeters / input.metersPerSkein) * input.gramsPerSkein);
  const skeinsNeeded = Math.max(1, Math.ceil(totalMeters / input.metersPerSkein));
  const unitMoney = createMoney(input.pricePerSkeinPaise);
  const estimatedCost = multiplyMoney(unitMoney, skeinsNeeded);

  return {
    baseMeters,
    bufferMeters,
    totalMeters,
    totalGrams,
    skeinsNeeded,
    estimatedCost,
    recommendedHookRange: `${spec.recommendedHookMinMm}–${spec.recommendedHookMaxMm} mm`,
    notions: ['Yarn tapestry needle', 'Locking stitch markers', 'Sharp yarn snips', 'Measuring tape'],
  };
}

export function splitYarnByColour(
  totalMeters: number,
  totalGrams: number,
  shares: ReadonlyArray<{ colourLabel: string; hex: string; sharePercent: number }>,
): ColourYarnBreakdown[] {
  return shares.map((s) => ({
    colourLabel: s.colourLabel,
    hex: s.hex,
    sharePercent: s.sharePercent,
    meters: Math.ceil((totalMeters * s.sharePercent) / 100),
    grams: Math.ceil((totalGrams * s.sharePercent) / 100),
  }));
}
