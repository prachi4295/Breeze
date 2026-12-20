import { z } from 'zod';
import type { ApiGatewayHttpEvent } from '../handlers/health.js';
import { HttpError } from './http.js';

/**
 * Cognito groups used for RBAC (NO custom attribute is used for roles).
 * Self-signup may only join "customer". Role/group changes happen strictly server-side.
 */
export const CognitoGroupSchema = z.enum(['customer', 'seller', 'support', 'admin']);
export type CognitoGroup = z.infer<typeof CognitoGroupSchema>;

export interface VerifiedIdentity {
  sub: string;
  groups: CognitoGroup[];
}

function parseGroupsClaim(raw: unknown): CognitoGroup[] {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw
          .replace(/^\[|\]$/g, '')
          .split(/[\s,]+/)
          .filter(Boolean)
      : [];

  const valid: CognitoGroup[] = [];
  for (const item of list) {
    const parsed = CognitoGroupSchema.safeParse(item);
    if (parsed.success && !valid.includes(parsed.data)) {
      valid.push(parsed.data);
    }
  }
  return valid;
}

/**
 * Extracts caller identity strictly from verified API Gateway Cognito JWT claims.
 * NEVER reads userId or role from request bodies or query strings.
 */
export function getVerifiedIdentity(event: ApiGatewayHttpEvent): VerifiedIdentity | null {
  const claims = event.requestContext?.authorizer?.jwt?.claims as
    | Record<string, unknown>
    | undefined;
  const sub = claims?.['sub'];
  if (!sub || typeof sub !== 'string' || sub.trim().length === 0) {
    return null;
  }

  const groups = parseGroupsClaim(claims?.['cognito:groups']);
  return { sub: sub.trim(), groups };
}

export function hasRole(identity: VerifiedIdentity, allowed: readonly CognitoGroup[]): boolean {
  return identity.groups.some((group) => allowed.includes(group));
}

export function requireIdentity(event: ApiGatewayHttpEvent): VerifiedIdentity {
  const identity = getVerifiedIdentity(event);
  if (!identity) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Verified Cognito JWT is required.');
  }
  return identity;
}

export function requireRole(
  event: ApiGatewayHttpEvent,
  allowed: readonly CognitoGroup[],
): VerifiedIdentity {
  const identity = requireIdentity(event);
  if (!hasRole(identity, allowed)) {
    throw new HttpError(403, 'FORBIDDEN', 'Insufficient role permissions.');
  }
  return identity;
}

export function isOwnerOrAdmin(identity: VerifiedIdentity, resourceOwnerId: string): boolean {
  return identity.groups.includes('admin') || identity.sub === resourceOwnerId;
}
