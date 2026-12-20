import { describe, expect, it } from 'vitest';
import { handler } from './me.js';

describe('GET /me handler', () => {
  it('returns 401 when Cognito JWT is missing', async () => {
    const res = await handler({});
    expect(res.statusCode).toBe(401);
  });

  it('returns verified sub and cognito:groups on GET', async () => {
    const res = await handler({
      requestContext: {
        http: { method: 'GET' },
        authorizer: {
          jwt: {
            claims: {
              sub: 'user-xyz',
              'cognito:groups': '[customer]',
            },
          },
        },
      },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ sub: 'user-xyz', groups: ['customer'] });
  });

  it('validates PUT /me body with shared Zod schema', async () => {
    const bad = await handler({
      requestContext: {
        http: { method: 'PUT' },
        authorizer: { jwt: { claims: { sub: 'user-xyz', 'cognito:groups': '[customer]' } } },
      },
      body: JSON.stringify({ displayName: 'x' }),
    });
    expect(bad.statusCode).toBe(400);

    const valid = await handler({
      requestContext: {
        http: { method: 'PUT' },
        authorizer: { jwt: { claims: { sub: 'user-xyz', 'cognito:groups': '[customer]' } } },
      },
      body: JSON.stringify({ displayName: 'Maya', skillLevel: 'intermediate' }),
    });
    expect(valid.statusCode).toBe(503);
  });
});
