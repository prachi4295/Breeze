import { UserProfileUpdateSchema } from '@crochet-studio/shared';
import { requireIdentity } from '../lib/auth.js';
import { errorResponse, HttpError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { logError, logInfo } from '../lib/logger.js';
import type { ApiGatewayHttpEvent, ApiGatewayHttpResponse } from './health.js';

export interface MeEvent extends ApiGatewayHttpEvent {
  body?: string | null;
}

/**
 * Authenticated GET /me and PUT /me handler.
 * Identity (sub, cognito:groups) is derived STRICTLY from verified Cognito JWT claims.
 * Request body is validated with shared UserProfileUpdateSchema.
 * No PII (email, displayName, token) is logged.
 *
 * NOTE: DynamoDB persistence is wired when crochet-studio-dev is deployed.
 */
export async function handler(event: MeEvent): Promise<ApiGatewayHttpResponse> {
  try {
    const identity = requireIdentity(event);
    const method = (event.requestContext?.http?.method ?? 'GET').toUpperCase();

    if (method === 'GET') {
      logInfo('me.get', { groupCount: identity.groups.length });
      return jsonResponse(200, {
        sub: identity.sub,
        groups: identity.groups,
      });
    }

    if (method === 'PUT') {
      const update = parseJsonBody(event.body, UserProfileUpdateSchema);
      logInfo('me.put.validated', {
        fieldCount: Object.keys(update).length,
        groupCount: identity.groups.length,
      });
      return jsonResponse(503, {
        error: {
          code: 'DYNAMODB_NOT_DEPLOYED',
          message:
            'Profile update validated successfully, but DynamoDB table crochet-studio-dev is not deployed yet.',
        },
      });
    }

    throw new HttpError(405, 'METHOD_NOT_ALLOWED', `Unsupported method ${method}.`);
  } catch (err) {
    logError('me.failed', { error: err instanceof Error ? err.name : 'UnknownError' });
    return errorResponse(err);
  }
}
