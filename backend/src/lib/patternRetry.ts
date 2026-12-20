import {
  PatternDslDocumentSchema,
  validateDslPattern,
  type DslValidationError,
  type PatternDslDocument,
} from '@crochet-studio/shared';

export type PatternRetryResult =
  | {
      status: 'VALID';
      attempts: number;
      pattern: PatternDslDocument;
      warnings: DslValidationError[];
    }
  | {
      status: 'INVALID';
      attempts: number;
      bestAttempt: PatternDslDocument | null;
      errors: string[];
    };

/**
 * Deterministic AI pattern generation retry pipeline:
 * 1. Calls generator (must return DSL JSON string).
 * 2. Validates JSON with Zod (PatternDslDocumentSchema).
 * 3. Runs deterministic validator (validateDslPattern) — LLM is NEVER trusted for counts.
 * 4. If invalid, retries up to maxRetries (default 2) feeding back exact errors.
 * 5. If still invalid, returns status: 'INVALID' with errors visible (never claims verified).
 */
export async function generateValidatedPatternWithRetry(
  generator: (previousErrors: string[]) => Promise<string>,
  maxRetries = 2,
): Promise<PatternRetryResult> {
  let lastErrors: string[] = [];
  let bestAttempt: PatternDslDocument | null = null;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const rawJson = await generator(lastErrors);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch {
      lastErrors = ['Model output was not valid JSON. Return DSL JSON only.'];
      continue;
    }

    const zodRes = PatternDslDocumentSchema.safeParse(parsedJson);
    if (!zodRes.success) {
      lastErrors = zodRes.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
      continue;
    }

    bestAttempt = zodRes.data;
    const validation = validateDslPattern(zodRes.data);
    if (validation.valid) {
      return {
        status: 'VALID',
        attempts: attempt,
        pattern: zodRes.data,
        warnings: validation.warnings,
      };
    }

    lastErrors = validation.errors.map((e) => e.message);
  }

  return {
    status: 'INVALID',
    attempts: maxRetries + 1,
    bestAttempt,
    errors: lastErrors,
  };
}
