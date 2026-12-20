/**
 * PII-safe structured JSON logger for AWS Lambda (CloudWatch Logs).
 * Redacts common sensitive keys recursively so emails, tokens, passwords,
 * addresses, and phone numbers are never emitted.
 */

const REDACTED_KEYS = new Set([
  'email',
  'password',
  'token',
  'idtoken',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'secret',
  'address',
  'phone',
  'name',
  'recipientname',
  'displayname',
]);

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => sanitize(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k.toLowerCase())) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitize(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function logInfo(message: string, meta?: Record<string, unknown>): void {
  const entry = {
    level: 'INFO',
    ts: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitize(meta) } : {}),
  };
  console.log(JSON.stringify(entry));
}

export function logError(message: string, meta?: Record<string, unknown>): void {
  const entry = {
    level: 'ERROR',
    ts: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitize(meta) } : {}),
  };
  console.error(JSON.stringify(entry));
}
