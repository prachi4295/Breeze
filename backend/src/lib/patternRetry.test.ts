import { describe, expect, it, vi } from 'vitest';
import { GOLDEN_TEDDY_BEAR_PATTERN } from '@crochet-studio/shared';
import { generateValidatedPatternWithRetry } from './patternRetry.js';

describe('generateValidatedPatternWithRetry', () => {
  it('auto-retries with exact validator errors and succeeds on retry', async () => {
    const broken = structuredClone(GOLDEN_TEDDY_BEAR_PATTERN);
    broken.sections[0]!.rounds[1]!.declaredStitchCount = 99;

    const generator = vi
      .fn<(errors: string[]) => Promise<string>>()
      .mockResolvedValueOnce(JSON.stringify(broken))
      .mockResolvedValueOnce(JSON.stringify(GOLDEN_TEDDY_BEAR_PATTERN));

    const result = await generateValidatedPatternWithRetry(generator, 2);
    expect(result.status).toBe('VALID');
    expect(result.attempts).toBe(2);
    expect(generator).toHaveBeenCalledTimes(2);
    expect(generator.mock.calls[1]![0].join(' ')).toContain('99');
  });

  it('returns INVALID with errors visible after exhausting max retries', async () => {
    const broken = structuredClone(GOLDEN_TEDDY_BEAR_PATTERN);
    broken.sections[0]!.rounds[1]!.declaredStitchCount = 77;
    const generator = vi.fn().mockResolvedValue(JSON.stringify(broken));

    const result = await generateValidatedPatternWithRetry(generator, 2);
    expect(result.status).toBe('INVALID');
    expect(result.attempts).toBe(3);
    if (result.status === 'INVALID') {
      expect(result.bestAttempt).not.toBeNull();
      expect(result.errors.some((e) => e.includes('77'))).toBe(true);
    }
  });
});
