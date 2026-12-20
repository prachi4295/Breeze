import { describe, expect, it } from 'vitest';
import { handler } from './aiGeneratePattern.js';

describe('aiGeneratePattern handler', () => {
  it('requires verified Cognito JWT claims', async () => {
    const res = await handler({
      body: JSON.stringify({ prompt: 'A lavender coaster set' }),
    });
    expect(res.statusCode).toBe(401);
  });

  it('validates input schema and returns 503 until Bedrock is deployed', async () => {
    const bad = await handler({
      requestContext: { authorizer: { jwt: { claims: { sub: 'user-1' } } } },
      body: JSON.stringify({ prompt: 'hi' }),
    });
    expect(bad.statusCode).toBe(400);

    const res = await handler({
      requestContext: { authorizer: { jwt: { claims: { sub: 'user-1' } } } },
      body: JSON.stringify({ prompt: 'A pastel spiral coaster set' }),
    });
    expect(res.statusCode).toBe(503);
  });
});
