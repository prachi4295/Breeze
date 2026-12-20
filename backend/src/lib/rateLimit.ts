import { HttpError } from './http.js';

/**
 * Per-user fixed-window rate limiter designed for DynamoDB atomic counters
 * (PK = RATELIMIT#<sub>#<operation>, SK = WIN#<windowStartEpoch>, ttl = windowEnd + 60).
 */

export interface RateLimitConfig {
  operation: string;
  maxRequests: number;
  windowSeconds: number;
}

export interface RateLimitCounterStore {
  increment(key: { pk: string; sk: string; ttl: number }): Promise<number>;
}

export function buildRateLimitKey(
  userSub: string,
  config: RateLimitConfig,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000),
): { pk: string; sk: string; ttl: number; resetAtEpoch: number } {
  const windowStart =
    Math.floor(nowEpochSeconds / config.windowSeconds) * config.windowSeconds;
  const resetAtEpoch = windowStart + config.windowSeconds;
  return {
    pk: `RATELIMIT#${userSub}#${config.operation}`,
    sk: `WIN#${windowStart}`,
    ttl: resetAtEpoch + 60,
    resetAtEpoch,
  };
}

export async function enforceRateLimit(
  store: RateLimitCounterStore,
  userSub: string,
  config: RateLimitConfig,
  nowEpochSeconds?: number,
): Promise<{ remaining: number; resetAtEpoch: number }> {
  const key = buildRateLimitKey(userSub, config, nowEpochSeconds);
  const count = await store.increment({ pk: key.pk, sk: key.sk, ttl: key.ttl });

  if (count > config.maxRequests) {
    throw new HttpError(
      429,
      'RATE_LIMITED',
      `Rate limit exceeded for ${config.operation}. Try again after ${new Date(key.resetAtEpoch * 1000).toISOString()}.`,
      { resetAtEpoch: key.resetAtEpoch },
    );
  }

  return {
    remaining: Math.max(0, config.maxRequests - count),
    resetAtEpoch: key.resetAtEpoch,
  };
}
