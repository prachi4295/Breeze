import { z } from 'zod';
import {
  CrochetPatternSchema,
  parsePatternText,
  validatePattern,
  validatePatternPart,
} from '@crochet-studio/shared';
import type { ApiGatewayHttpResponse } from './health.js';

export interface ValidatePatternEvent {
  body?: string | null;
}

const ValidateRequestSchema = z.union([
  z.object({
    mode: z.literal('text'),
    notation: z.string().min(1).max(20_000),
    construction: z.enum(['flat', 'round', 'spiral']).default('spiral'),
  }),
  z.object({
    mode: z.literal('pattern'),
    pattern: CrochetPatternSchema,
  }),
]);

const JSON_HEADERS = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
};

/**
 * Stateless deterministic pattern validation Lambda.
 * Validates all inputs with shared Zod schemas from @crochet-studio/shared.
 * No PII logged.
 */
export async function handler(event: ValidatePatternEvent): Promise<ApiGatewayHttpResponse> {
  if (!event.body) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Request body is required' }),
    };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(event.body);
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Request body must be valid JSON' }),
    };
  }

  const parsed = ValidateRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: 'Validation schema mismatch',
        details: parsed.error.issues,
      }),
    };
  }

  if (parsed.data.mode === 'text') {
    const parseResult = parsePatternText(parsed.data.notation);
    const topology = validatePatternPart({
      id: 'input-part',
      name: 'Main Part',
      construction: parsed.data.construction,
      rows: parseResult.rows,
    });
    const issues = [...parseResult.issues, ...topology.issues];
    const errorCount = issues.filter((i) => i.severity === 'error').length;
    const warningCount = issues.filter((i) => i.severity === 'warning').length;

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        valid: errorCount === 0 && parseResult.rows.length > 0,
        errorCount,
        warningCount,
        totalStitches: topology.totalStitches,
        issues,
        rowSummaries: topology.rowSummaries,
      }),
    };
  }

  const report = validatePattern(parsed.data.pattern);
  return {
    statusCode: 200,
    headers: JSON_HEADERS,
    body: JSON.stringify(report),
  };
}
