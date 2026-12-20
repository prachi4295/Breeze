import { describe, expect, it } from 'vitest';
import { parsePatternText, validatePattern, validatePatternPart } from './validator.js';

describe('deterministic pattern parser and validator', () => {
  it('parses valid spiral coaster notation and validates stitch topology', () => {
    const text = [
      '# Simple coaster',
      'Round 1: mr, sc 6 (6)',
      'Round 2: *inc* x6 (12)',
      'Round 3: *sc 1, inc 1* x6 (18)',
      'Round 4: sc 18 (18)',
    ].join('\n');

    const parsed = parsePatternText(text);
    expect(parsed.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(parsed.rows).toHaveLength(4);

    const report = validatePatternPart({
      id: 'base',
      name: 'Coaster Base',
      construction: 'spiral',
      rows: parsed.rows,
    });

    expect(report.valid).toBe(true);
    expect(report.errorCount).toBe(0);
    expect(report.totalStitches).toBe(54);
  });

  it('catches consumed stitch mismatch between rows', () => {
    const parsed = parsePatternText(
      [
        'Round 1: mr, sc 6 (6)',
        'Round 2: *inc* x5 (10)',
      ].join('\n'),
    );

    const report = validatePatternPart({
      id: 'bad',
      name: 'Bad Sphere',
      construction: 'round',
      rows: parsed.rows,
    });

    expect(report.valid).toBe(false);
    expect(report.issues.some((i) => i.code === 'STITCH_CONSUMED_MISMATCH')).toBe(true);
  });

  it('catches expected count mismatch and unknown stitches', () => {
    const parsed = parsePatternText(
      [
        'Round 1: mr, sc 6 (8)',
        'Round 2: xyz 6 (6)',
      ].join('\n'),
    );

    expect(parsed.issues.some((i) => i.code === 'UNKNOWN_STITCH')).toBe(true);

    const report = validatePatternPart({
      id: 'mismatch',
      name: 'Count Mismatch',
      construction: 'round',
      rows: parsed.rows,
    });

    expect(report.valid).toBe(false);
    expect(report.issues.some((i) => i.code === 'EXPECTED_COUNT_MISMATCH')).toBe(true);
  });

  it('validates a multi-part CrochetPattern', () => {
    const now = '2026-12-20T08:00:00.000Z';
    const report = validatePattern({
      id: 'pat_multi',
      title: 'Mini Bell',
      description: 'Two-part pattern.',
      difficulty: 'beginner',
      hookSizeMm: 3.5,
      yarnWeight: 'dk',
      schemaVersion: 1,
      createdAt: now,
      updatedAt: now,
      parts: [
        {
          id: 'cap',
          name: 'Cap',
          construction: 'spiral',
          rows: parsePatternText('Round 1: mr, sc 6 (6)\nRound 2: *inc* x6 (12)').rows,
        },
        {
          id: 'handle',
          name: 'Handle',
          construction: 'flat',
          rows: parsePatternText('Row 1: ch 10 (10)\nRow 2: sc 10 (10)').rows,
        },
      ],
    });

    expect(report.valid).toBe(true);
    expect(report.rowSummaries).toHaveLength(4);
    expect(report.totalStitches).toBe(38);
  });
});
