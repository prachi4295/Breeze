import { describe, expect, it } from 'vitest';
import {
  compileSectionToCommands,
  compileSectionToGraph,
  formatDslRound,
  GOLDEN_TEDDY_BEAR_PATTERN,
  parseConventionalLine,
  validateDslPattern,
  type PatternDslDocument,
} from './patternDsl.js';
import { validateGraph } from './crochet/graph.js';

function makeDoc(lines: string[], overrides: Partial<PatternDslDocument> = {}): PatternDslDocument {
  return {
    version: 1,
    metadata: {
      title: 'Test Pattern',
      difficulty: 'beginner',
      finishedSize: '8 cm',
      gauge: '6 sc = 2.5 cm',
      yarnWeight: 'dk',
      hookSizeMm: 3.5,
    },
    materials: [{ name: 'Cotton Yarn', quantity: 50, unit: 'g' }],
    abbreviations: ['mr', 'ch', 'sc', 'inc', 'dec'],
    sections: [
      {
        id: 'main',
        name: 'Main',
        construction: 'spiral',
        rounds: lines.map(parseConventionalLine),
      },
    ],
    ...overrides,
  };
}

describe('Pattern DSL parser, formatter, deterministic validator (20+ cases), and compiler', () => {
  it('1. parser round-trips conventional text accurately', () => {
    const line = 'R3: (sc, inc) x 6 [18]';
    const parsed = parseConventionalLine(line);
    expect(formatDslRound(parsed)).toBe(line);
    expect(parsed.declaredStitchCount).toBe(18);
  });

  it('2. parser preserves colour suffix on round-trip', () => {
    const line = 'R4: sc 18 [18] #DCD4EF';
    expect(formatDslRound(parseConventionalLine(line))).toBe(line);
  });

  it('3. golden teddy bear head/body pattern validates cleanly', () => {
    const res = validateDslPattern(GOLDEN_TEDDY_BEAR_PATTERN);
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.computedCountsBySection['teddy-head']).toEqual([6, 12, 18, 24, 24, 24, 18, 12, 6]);
    expect(res.computedCountsBySection['teddy-body']).toEqual([6, 12, 18, 18, 18, 12]);
  });

  it('4. golden teddy bear Head compiles to a valid 3D CrochetGraph', () => {
    const head = GOLDEN_TEDDY_BEAR_PATTERN.sections[0]!;
    const cmds = compileSectionToCommands(head);
    expect(cmds).toHaveLength(8);
    const graph = compileSectionToGraph(head);
    expect(() => validateGraph(graph)).not.toThrow();
    expect(graph.rows).toHaveLength(9);
  });

  it('5. valid flat swatch with chain and sc rows', () => {
    const doc = makeDoc(['R1: ch 10 [10]', 'R2: sc 10 [10]', 'R3: hdc 10 [10]']);
    doc.sections[0]!.construction = 'flat';
    expect(validateDslPattern(doc).valid).toBe(true);
  });

  it('6. valid constant cylinder', () => {
    expect(validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: sc 6 [6]', 'R3: sc 6 [6]'])).valid).toBe(true);
  });

  it('7. valid double crochet round', () => {
    expect(validateDslPattern(makeDoc(['R1: mr 8 [8]', 'R2: dc 8 [8]'])).valid).toBe(true);
  });

  it('8. valid slip stitch join round', () => {
    expect(validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: slst 6 [6]'])).valid).toBe(true);
  });

  it('9. valid increase round (6 -> 12)', () => {
    expect(validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: (inc) x 6 [12]'])).valid).toBe(true);
  });

  it('10. valid decrease round (12 -> 6)', () => {
    expect(
      validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: (inc) x 6 [12]', 'R3: (dec) x 6 [6]'])).valid,
    ).toBe(true);
  });

  it('11. valid mixed group (sc 2, inc) x 6 [24]', () => {
    expect(
      validateDslPattern(
        makeDoc(['R1: mr 6 [6]', 'R2: (inc) x 6 [12]', 'R3: (sc, inc) x 6 [18]', 'R4: (sc 2, inc) x 6 [24]']),
      ).valid,
    ).toBe(true);
  });

  it('12. rejects declared stitch count mismatch (too high)', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: sc 6 [8]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'DECLARED_COUNT_MISMATCH' && e.expected === 8 && e.actual === 6)).toBe(true);
  });

  it('13. rejects declared stitch count mismatch (too low)', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: (inc) x 6 [10]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'DECLARED_COUNT_MISMATCH')).toBe(true);
  });

  it('14. rejects impossible decrease exceeding previous round loops', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: (dec) x 4 [4]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'IMPOSSIBLE_DECREASE')).toBe(true);
  });

  it('15. rejects impossible increase exceeding previous round loops', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: (inc) x 8 [16]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'IMPOSSIBLE_INCREASE')).toBe(true);
  });

  it('16. rejects consumed loop mismatch (under-consuming)', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: sc 4 [4]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'CONSUMED_MISMATCH')).toBe(true);
  });

  it('17. rejects consumed loop mismatch (over-consuming)', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R2: sc 9 [9]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'CONSUMED_MISMATCH')).toBe(true);
  });

  it('18. rejects missing materials', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]'], { materials: [] }));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'MISSING_MATERIALS')).toBe(true);
  });

  it('19. rejects first round without foundation stitch (ch or mr)', () => {
    const res = validateDslPattern(makeDoc(['R1: sc 6 [6]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'IMPOSSIBLE_INSTRUCTION')).toBe(true);
  });

  it('20. rejects non-sequential round numbers', () => {
    const res = validateDslPattern(makeDoc(['R1: mr 6 [6]', 'R3: sc 6 [6]']));
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'NON_SEQUENTIAL_ROUND')).toBe(true);
  });

  it('21. warns on colour change continuity', () => {
    const res = validateDslPattern(
      makeDoc(['R1: mr 6 [6] #D99BA6', 'R2: sc 6 [6] #DCD4EF']),
    );
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.code === 'COLOUR_CONTINUITY')).toBe(true);
  });

  it('22. warns on missing assembly notes for multi-section pattern', () => {
    const doc = structuredClone(GOLDEN_TEDDY_BEAR_PATTERN);
    doc.sections[0]!.assemblyNotes = '';
    const res = validateDslPattern(doc);
    expect(res.valid).toBe(true);
    expect(res.warnings.some((w) => w.code === 'MISSING_ASSEMBLY_NOTES')).toBe(true);
  });

  it('23. throws on invalid conventional line syntax', () => {
    expect(() => parseConventionalLine('not a valid line')).toThrow();
    expect(() => parseConventionalLine('R1: sc 6')).toThrow();
    expect(() => parseConventionalLine('R1: bogus 6 [6]')).toThrow();
  });
});
