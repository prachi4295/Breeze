import { describe, expect, it } from 'vitest';
import { parsePatternText } from '@crochet-studio/shared';
import { buildProceduralLayout } from './proceduralLayout.js';

describe('procedural 3D crochet layout engine', () => {
  it('generates deterministic spiral stitch coordinates', () => {
    const rows = parsePatternText(
      [
        'Round 1: mr, sc 6 (6)',
        'Round 2: *inc* x6 (12)',
      ].join('\n'),
    ).rows;

    const layout = buildProceduralLayout({
      id: 'coaster',
      name: 'Coaster',
      construction: 'spiral',
      colorHex: '#D99BA6',
      rows,
    });

    expect(layout.totalRows).toBe(2);
    expect(layout.totalStitches).toBe(13); // 1 mr + 6 sc + 6 inc
    expect(layout.nodes[0]?.code).toBe('mr');
    expect(layout.nodes[12]?.rowIndex).toBe(2);
    expect(layout.boundingRadius).toBeGreaterThan(0.5);
  });

  it('alternates row direction for flat construction', () => {
    const rows = parsePatternText(
      [
        'Row 1: ch 4 (4)',
        'Row 2: sc 4 (4)',
      ].join('\n'),
    ).rows;

    const layout = buildProceduralLayout({
      id: 'swatch',
      name: 'Flat Swatch',
      construction: 'flat',
      rows,
    });

    const row1 = layout.nodes.filter((n) => n.rowIndex === 1);
    const row2 = layout.nodes.filter((n) => n.rowIndex === 2);
    expect(row1[0]!.position[0]).toBeLessThan(row1[3]!.position[0]);
    expect(row2[0]!.position[0]).toBeGreaterThan(row2[3]!.position[0]);
  });
});
