import { describe, expect, it } from 'vitest';
import { HttpError } from './http.js';
import { enforceRateLimit, type RateLimitCounterStore } from './rateLimit.js';

function createMemoryCounterStore(): RateLimitCounterStore {
  const map = new Map<string, number>();
  return {
    async increment({ pk, sk }) {
      const k = `${pk}|${sk}`;
      const next = (map.get(k) ?? 0) + 1;
      map.set(k, next);
      return next;
    },
  };
}

describe('per-user DynamoDB rate limiter helper', () => {
  it('allows requests within the window and throws 429 once exceeded', async () => {
    const store = createMemoryCounterStore();
    const cfg = { operation: 'ai_generate', maxRequests: 2, windowSeconds: 60 };

    const r1 = await enforceRateLimit(store, 'user-1', cfg, 1_700_000_010);
    expect(r1.remaining).toBe(1);

    const r2 = await enforceRateLimit(store, 'user-1', cfg, 1_700_000_020);
    expect(r2.remaining).toBe(0);

    await expect(enforceRateLimit(store, 'user-1', cfg, 1_700_000_030)).rejects.toThrow(
      HttpError,
    );

    // Different user has isolated bucket
    const other = await enforceRateLimit(store, 'user-2', cfg, 1_700_000_030);
    expect(other.remaining).toBe(1);

    // Next time window resets cleanly
    const nextWindow = await enforceRateLimit(store, 'user-1', cfg, 1_700_000_065);
    expect(nextWindow.remaining).toBe(1);
  });
});
