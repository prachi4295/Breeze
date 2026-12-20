import { describe, expect, it } from 'vitest';
import { hashPassword, signJwt, verifyJwt, verifyPassword } from './security.js';

describe('EC2 self-hosted auth helpers (scrypt + HS256 JWT)', () => {
  it('hashes and verifies passwords with random salts', () => {
    const h1 = hashPassword('Str0ngCrochet!');
    const h2 = hashPassword('Str0ngCrochet!');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('Str0ngCrochet!', h1)).toBe(true);
    expect(verifyPassword('WrongPass!', h1)).toBe(false);
  });

  it('signs and verifies HS256 JWTs and rejects tampering or expiry', () => {
    const secret = 'test-jwt-secret-at-least-16-chars';
    const token = signJwt('user-1', 'customer', secret, 60, 1_700_000_000);
    expect(verifyJwt(token, secret, 1_700_000_030)).toMatchObject({
      sub: 'user-1',
      role: 'customer',
    });

    // Expired
    expect(verifyJwt(token, secret, 1_700_000_061)).toBeNull();
    // Tampered
    expect(verifyJwt(token + 'x', secret, 1_700_000_030)).toBeNull();
    // Wrong secret
    expect(verifyJwt(token, 'other-secret-at-least-16-chars', 1_700_000_030)).toBeNull();
  });
});
