import { describe, expect, it } from 'vitest';
import { handler } from './health.js';

describe('health handler', () => {
  it('returns 200 ok with INR currency metadata', async () => {
    const res = await handler({});
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body) as { status: string; currency: string };
    expect(body.status).toBe('ok');
    expect(body.currency).toBe('INR');
  });
});
