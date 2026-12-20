import { describe, expect, it } from 'vitest';
import { StitchCodeSchema } from '@crochet-studio/shared';
import { z } from 'zod';
import { errorResponse, HttpError, parseJsonBody } from './http.js';

describe('backend validation and typed error responses', () => {
  const SampleSchema = z.object({
    stitch: StitchCodeSchema,
    count: z.number().int().positive(),
  });

  it('parses valid JSON matching shared Zod schema', () => {
    const parsed = parseJsonBody(JSON.stringify({ stitch: 'sc', count: 6 }), SampleSchema);
    expect(parsed).toEqual({ stitch: 'sc', count: 6 });
  });

  it('throws typed 400 HttpError on missing body, bad JSON, or schema failure', () => {
    expect(() => parseJsonBody(null, SampleSchema)).toThrow(HttpError);
    expect(() => parseJsonBody('{bad', SampleSchema)).toThrow(HttpError);
    expect(() => parseJsonBody(JSON.stringify({ stitch: 'invalid', count: 0 }), SampleSchema)).toThrow(
      HttpError,
    );
  });

  it('formats HttpError and unexpected errors safely', () => {
    const r403 = errorResponse(new HttpError(403, 'FORBIDDEN', 'Denied'));
    expect(r403.statusCode).toBe(403);
    expect(JSON.parse(r403.body)).toEqual({ error: { code: 'FORBIDDEN', message: 'Denied' } });

    const r500 = errorResponse(new Error('sensitive internal detail'));
    expect(r500.statusCode).toBe(500);
    expect(r500.body).not.toContain('sensitive internal detail');
  });
});
