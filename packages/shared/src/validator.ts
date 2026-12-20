import { z } from 'zod';
import {
  computeRowStitchTotals,
  type CrochetPattern,
  type PatternPart,
  type PatternRow,
  type PatternStep,
} from './pattern.js';
import { getStitchDefinition, StitchCodeSchema, type StitchCode } from './stitches.js';

/**
 * Deterministic crochet pattern parser and stitch topology validator.
 * Pure TypeScript — shared by Pattern Studio (frontend) and /patterns/validate (Lambda).
 */

export const IssueSeveritySchema = z.enum(['error', 'warning']);
export type IssueSeverity = z.infer<typeof IssueSeveritySchema>;

export const PatternIssueSchema = z.object({
  severity: IssueSeveritySchema,
  code: z.string(),
  message: z.string(),
  partId: z.string().optional(),
  rowIndex: z.number().int().positive().optional(),
  line: z.number().int().positive().optional(),
});

export type PatternIssue = z.infer<typeof PatternIssueSchema>;

export interface RowValidationSummary {
  partId: string;
  rowIndex: number;
  label: string;
  consumed: number;
  produced: number;
  expected: number;
  previousProduced: number | null;
  isValid: boolean;
}

export interface ValidationReport {
  valid: boolean;
  errorCount: number;
  warningCount: number;
  totalStitches: number;
  issues: PatternIssue[];
  rowSummaries: RowValidationSummary[];
}

export interface ParseResult {
  rows: PatternRow[];
  issues: PatternIssue[];
}

const ROW_HEADER_RE = /^(?:(round|row|r)\s*(\d+))\s*:\s*(.+)$/i;
const EXPECTED_COUNT_RE = /[[(](\d+)\s*(?:sts?|stitches?)?[\])]\s*$/i;
const REPEAT_GROUP_RE = /^[*([]([^*)\]]+)[*\])]\s*(?:x|\*)\s*(\d+)$/i;
const SINGLE_STEP_RE = /^([a-z]+)(?:\s+(\d+))?$/i;

function normalizeStitchToken(raw: string): StitchCode | null {
  const lower = raw.toLowerCase().replace(/[^a-z]/g, '');
  const alias = lower === 'ss' || lower === 'sl' ? 'slst' : lower;
  const parsed = StitchCodeSchema.safeParse(alias);
  return parsed.success ? parsed.data : null;
}

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inStar = false;
  let parenDepth = 0;

  for (const ch of input) {
    if (ch === '*') {
      inStar = !inStar;
      current += ch;
    } else if (ch === '(' || ch === '[') {
      parenDepth += 1;
      current += ch;
    } else if (ch === ')' || ch === ']') {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (ch === ',' && !inStar && parenDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) parts.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseStepSegment(
  segment: string,
  line: number,
  issues: PatternIssue[],
): PatternStep[] {
  const repeatMatch = REPEAT_GROUP_RE.exec(segment.trim());
  if (repeatMatch) {
    const innerText = repeatMatch[1] ?? '';
    const times = Number.parseInt(repeatMatch[2] ?? '1', 10);
    if (!Number.isFinite(times) || times <= 0 || times > 200) {
      issues.push({
        severity: 'error',
        code: 'INVALID_REPEAT_COUNT',
        line,
        message: `Repeat count "${repeatMatch[2]}" must be an integer between 1 and 200.`,
      });
      return [];
    }

    const innerParts = innerText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const expanded: PatternStep[] = [];
    for (const part of innerParts) {
      const match = SINGLE_STEP_RE.exec(part);
      if (!match) {
        issues.push({
          severity: 'error',
          code: 'SYNTAX_ERROR',
          line,
          message: `Could not parse repeat step "${part}". Expected format like "sc 2" or "inc".`,
        });
        continue;
      }
      const code = normalizeStitchToken(match[1] ?? '');
      if (!code) {
        issues.push({
          severity: 'error',
          code: 'UNKNOWN_STITCH',
          line,
          message: `Unknown stitch code "${match[1]}".`,
        });
        continue;
      }
      const count = match[2] ? Number.parseInt(match[2], 10) : 1;
      expanded.push({
        stitch: code,
        count,
        repeatGroup: { times, label: innerText.trim() },
      });
    }
    return expanded;
  }

  const match = SINGLE_STEP_RE.exec(segment.trim());
  if (!match) {
    issues.push({
      severity: 'error',
      code: 'SYNTAX_ERROR',
      line,
      message: `Could not parse step "${segment}". Expected format like "sc 6", "mr", or "*sc 1, inc 1* x6".`,
    });
    return [];
  }

  const code = normalizeStitchToken(match[1] ?? '');
  if (!code) {
    issues.push({
      severity: 'error',
      code: 'UNKNOWN_STITCH',
      line,
      message: `Unknown stitch code "${match[1]}".`,
    });
    return [];
  }

  const count = match[2] ? Number.parseInt(match[2], 10) : 1;
  if (!Number.isFinite(count) || count <= 0 || count > 500) {
    issues.push({
      severity: 'error',
      code: 'INVALID_STITCH_COUNT',
      line,
      message: `Stitch count "${match[2]}" must be an integer between 1 and 500.`,
    });
    return [];
  }

  return [{ stitch: code, count }];
}

/**
 * Parses plain-text crochet row/round notation into structured PatternRow objects.
 * Example:
 *   Round 1: mr, sc 6 (6)
 *   Round 2: *inc* x6 (12)
 *   Round 3: *sc 1, inc 1* x6 (18)
 */
export function parsePatternText(text: string): ParseResult {
  const rows: PatternRow[] = [];
  const issues: PatternIssue[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }

    const headerMatch = ROW_HEADER_RE.exec(trimmed);
    if (!headerMatch) {
      issues.push({
        severity: 'error',
        code: 'MISSING_ROW_HEADER',
        line: lineNum,
        message: `Line ${lineNum} must start with "Row N:" or "Round N:" (e.g. "Round 1: mr, sc 6 (6)").`,
      });
      return;
    }

    const kindWord = (headerMatch[1] ?? 'Row').toLowerCase();
    const rowIndex = Number.parseInt(headerMatch[2] ?? '0', 10);
    const label =
      kindWord === 'round' ? `Round ${rowIndex}` : kindWord === 'r' ? `R${rowIndex}` : `Row ${rowIndex}`;

    let body = (headerMatch[3] ?? '').trim();
    let expectedStitchCount: number | null = null;

    const expectedMatch = EXPECTED_COUNT_RE.exec(body);
    if (expectedMatch) {
      expectedStitchCount = Number.parseInt(expectedMatch[1] ?? '0', 10);
      body = body.slice(0, expectedMatch.index).trim();
    }

    const segments = splitTopLevelCommas(body);
    const steps: PatternStep[] = [];
    for (const seg of segments) {
      steps.push(...parseStepSegment(seg, lineNum, issues));
    }

    if (steps.length === 0) {
      issues.push({
        severity: 'error',
        code: 'EMPTY_ROW',
        line: lineNum,
        rowIndex,
        message: `${label} contains no valid stitches.`,
      });
      return;
    }

    const dummyRow: PatternRow = {
      index: rowIndex,
      label,
      steps,
      expectedStitchCount: 0,
      turningChain: 0,
    };
    const { produced } = computeRowStitchTotals(dummyRow, getStitchDefinition);

    if (expectedStitchCount === null) {
      issues.push({
        severity: 'warning',
        code: 'MISSING_EXPECTED_COUNT',
        line: lineNum,
        rowIndex,
        message: `${label} has no explicit stitch count in parentheses; inferred (${produced}).`,
      });
    }

    rows.push({
      index: rowIndex,
      label,
      steps,
      expectedStitchCount: expectedStitchCount ?? produced,
      turningChain: 0,
    });
  });

  return { rows, issues };
}

/**
 * Validates stitch topology for a single pattern part.
 */
export function validatePatternPart(part: PatternPart): ValidationReport {
  const issues: PatternIssue[] = [];
  const rowSummaries: RowValidationSummary[] = [];
  let previousProduced: number | null = null;
  let totalStitches = 0;

  for (let i = 0; i < part.rows.length; i++) {
    const row = part.rows[i];
    if (!row) continue;
    const expectedIndex = i + 1;
    let rowValid = true;

    if (row.index !== expectedIndex) {
      issues.push({
        severity: 'warning',
        code: 'NON_SEQUENTIAL_INDEX',
        partId: part.id,
        rowIndex: row.index,
        message: `${part.name} / ${row.label}: expected row index ${expectedIndex}, got ${row.index}.`,
      });
    }

    const { consumed, produced } = computeRowStitchTotals(row, getStitchDefinition);
    totalStitches += produced;

    if (produced <= 0) {
      rowValid = false;
      issues.push({
        severity: 'error',
        code: 'ZERO_STITCH_ROW',
        partId: part.id,
        rowIndex: row.index,
        message: `${part.name} / ${row.label}: produces 0 stitches.`,
      });
    }

    if (produced !== row.expectedStitchCount) {
      rowValid = false;
      issues.push({
        severity: 'error',
        code: 'EXPECTED_COUNT_MISMATCH',
        partId: part.id,
        rowIndex: row.index,
        message: `${part.name} / ${row.label}: produced ${produced} stitch(es), but expected (${row.expectedStitchCount}).`,
      });
    }

    if (previousProduced === null) {
      const hasFoundation = row.steps.some((s) => getStitchDefinition(s.stitch).isFoundation);
      if (!hasFoundation) {
        issues.push({
          severity: 'warning',
          code: 'NO_FOUNDATION_STITCH',
          partId: part.id,
          rowIndex: row.index,
          message: `${part.name} / ${row.label}: first row has no magic ring (mr) or foundation chain (ch).`,
        });
      }
    } else if (consumed !== previousProduced) {
      rowValid = false;
      issues.push({
        severity: 'error',
        code: 'STITCH_CONSUMED_MISMATCH',
        partId: part.id,
        rowIndex: row.index,
        message: `${part.name} / ${row.label}: consumes ${consumed} stitch(es), but previous row produced ${previousProduced}.`,
      });
    }

    rowSummaries.push({
      partId: part.id,
      rowIndex: row.index,
      label: row.label,
      consumed,
      produced,
      expected: row.expectedStitchCount,
      previousProduced,
      isValid: rowValid,
    });

    previousProduced = produced;
  }

  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.filter((issue) => issue.severity === 'warning').length;

  return {
    valid: errorCount === 0,
    errorCount,
    warningCount,
    totalStitches,
    issues,
    rowSummaries,
  };
}

/**
 * Validates every part of a complete CrochetPattern.
 */
export function validatePattern(pattern: CrochetPattern): ValidationReport {
  const issues: PatternIssue[] = [];
  const rowSummaries: RowValidationSummary[] = [];
  let totalStitches = 0;

  for (const part of pattern.parts) {
    const partReport = validatePatternPart(part);
    issues.push(...partReport.issues);
    rowSummaries.push(...partReport.rowSummaries);
    totalStitches += partReport.totalStitches;
  }

  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.filter((issue) => issue.severity === 'warning').length;

  return {
    valid: errorCount === 0,
    errorCount,
    warningCount,
    totalStitches,
    issues,
    rowSummaries,
  };
}
