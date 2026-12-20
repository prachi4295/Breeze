import { describe, expect, it } from 'vitest';
import { getVerifiedIdentity, hasRole, isOwnerOrAdmin, requireRole } from './auth.js';
import { HttpError } from './http.js';

describe('JWT cognito:groups auth and role guards', () => {
  it('returns null when verified JWT sub claim is missing', () => {
    expect(getVerifiedIdentity({})).toBeNull();
    expect(
      getVerifiedIdentity({ requestContext: { authorizer: { jwt: { claims: {} } } } }),
    ).toBeNull();
  });

  it('parses cognito:groups string or array and ignores unknown groups', () => {
    const id = getVerifiedIdentity({
      requestContext: {
        authorizer: {
          jwt: {
            claims: {
              sub: 'user-123',
              'cognito:groups': '[customer seller unknown_role]',
            },
          },
        },
      },
    });
    expect(id).toEqual({ sub: 'user-123', groups: ['customer', 'seller'] });
  });

  it('ignores custom:role attributes (uses cognito:groups only)', () => {
    const id = getVerifiedIdentity({
      requestContext: {
        authorizer: {
          jwt: {
            claims: {
              sub: 'user-456',
              'custom:role': 'admin',
            },
          },
        },
      },
    });
    expect(id).toEqual({ sub: 'user-456', groups: [] });
  });

  it('enforces role and ownership guards', () => {
    const sellerEvent = {
      requestContext: {
        authorizer: {
          jwt: { claims: { sub: 'seller-1', 'cognito:groups': '[seller]' } },
        },
      },
    };
    const seller = requireRole(sellerEvent, ['seller', 'admin']);
    expect(hasRole(seller, ['seller'])).toBe(true);
    expect(isOwnerOrAdmin(seller, 'seller-1')).toBe(true);
    expect(isOwnerOrAdmin(seller, 'seller-2')).toBe(false);

    expect(() => requireRole(sellerEvent, ['admin'])).toThrowError(HttpError);
    expect(() => requireRole({}, ['customer'])).toThrowError(HttpError);
  });
});
