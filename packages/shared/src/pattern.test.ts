import { describe, expect, it } from 'vitest';
import { getStitchDefinition, STITCH_DEFINITIONS } from './stitches.js';
import { computeRowStitchTotals, CrochetPatternSchema } from './pattern.js';

describe('stitch definitions and pattern DSL', () => {
  it('defines stitch consume/produce invariants', () => {
    expect(getStitchDefinition('sc').consumes).toBe(1);
    expect(getStitchDefinition('sc').produces).toBe(1);
    expect(getStitchDefinition('inc').consumes).toBe(1);
    expect(getStitchDefinition('inc').produces).toBe(2);
    expect(getStitchDefinition('dec').consumes).toBe(2);
    expect(getStitchDefinition('dec').produces).toBe(1);
    expect(STITCH_DEFINITIONS.dc.heightUnits).toBeGreaterThan(STITCH_DEFINITIONS.sc.heightUnits);
  });

  it('computes row stitch totals accurately', () => {
    const totals = computeRowStitchTotals(
      {
        index: 3,
        label: 'Round 3',
        expectedStitchCount: 18,
        turningChain: 0,
        steps: [
          { stitch: 'sc', count: 1, repeatGroup: { times: 6 } },
          { stitch: 'inc', count: 1, repeatGroup: { times: 6 } },
        ],
      },
      getStitchDefinition,
    );

    expect(totals.consumed).toBe(12);
    expect(totals.produced).toBe(18);
  });

  it('validates a full crochet pattern schema', () => {
    const now = '2026-12-20T08:00:00.000Z';
    const parsed = CrochetPatternSchema.safeParse({
      id: 'pat_coaster_01',
      title: 'Minimal Spiral Coaster',
      description: 'Quick cotton coaster worked in continuous spiral rounds.',
      difficulty: 'beginner',
      hookSizeMm: 4,
      yarnWeight: 'worsted',
      schemaVersion: 1,
      createdAt: now,
      updatedAt: now,
      parts: [
        {
          id: 'part_base',
          name: 'Base',
          construction: 'spiral',
          colorHex: '#D99BA6',
          rows: [
            {
              index: 1,
              label: 'Round 1',
              turningChain: 0,
              expectedStitchCount: 6,
              steps: [
                { stitch: 'mr', count: 1 },
                { stitch: 'sc', count: 6 },
              ],
            },
          ],
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });
});
