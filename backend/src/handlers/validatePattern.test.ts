import { describe, expect, it } from 'vitest';
import { handler } from './validatePattern.js';

describe('validatePattern handler', () => {
  it('validates plain-text pattern notation deterministically', async () => {
    const res = await handler({
      body: JSON.stringify({
        mode: 'text',
        construction: 'spiral',
        notation: 'Round 1: mr, sc 6 (6)\nRound 2: *inc* x6 (12)',
      }),
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body) as { valid: boolean; totalStitches: number };
    expect(body.valid).toBe(true);
    expect(body.totalStitches).toBe(18);
  });

  it('returns 400 on invalid JSON or schema mismatch', async () => {
    expect((await handler({ body: '{bad json' })).statusCode).toBe(400);
    expect((await handler({ body: JSON.stringify({ mode: 'unknown' }) })).statusCode).toBe(400);
  });
});
