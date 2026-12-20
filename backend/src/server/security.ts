import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Pure Node.js crypto authentication helpers for self-hosted EC2 + RDS auth.
 * Replaces Cognito when running exclusively on EC2 + RDS + S3.
 */

export type AppRole = 'customer' | 'seller' | 'support' | 'admin';

export interface AuthTokenPayload {
  sub: string;
  role: AppRole;
  iat: number;
  exp: number;
}

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hex] = parts;
  if (!salt || !hex) return false;
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replaceAll('-', '+').replaceAll('_', '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signJwt(
  sub: string,
  role: AppRole,
  secret: string,
  ttlSeconds = 86_400,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000),
): string {
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters.');
  }
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub,
      role,
      iat: nowEpochSeconds,
      exp: nowEpochSeconds + ttlSeconds,
    } satisfies AuthTokenPayload),
  );
  const signature = createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest();
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

export function verifyJwt(
  token: string,
  secret: string,
  nowEpochSeconds: number = Math.floor(Date.now() / 1000),
): AuthTokenPayload | null {
  if (!secret || !token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const expectedSig = base64UrlEncode(
    createHmac('sha256', secret).update(`${header}.${payload}`).digest(),
  );
  const a = Buffer.from(expectedSig, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as AuthTokenPayload;
    if (!parsed.sub || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= nowEpochSeconds) return null;
    return parsed;
  } catch {
    return null;
  }
}
