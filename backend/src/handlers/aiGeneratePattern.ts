import { AiDesignRequestSchema } from '@crochet-studio/shared';
import { requireIdentity } from '../lib/auth.js';
import { errorResponse, jsonResponse, parseJsonBody } from '../lib/http.js';
import { logError, logInfo } from '../lib/logger.js';
import type { ApiGatewayHttpEvent, ApiGatewayHttpResponse } from './health.js';

export interface AiGenerateEvent extends ApiGatewayHttpEvent {
  body?: string | null;
}

/**
 * AI Pattern Generator Lambda stub (Amazon Bedrock integration planned for Prompt 5+).
 * Derives identity strictly from verified Cognito JWT claims (`sub`, `cognito:groups`).
 * Validates all inputs with shared Zod schemas. No PII logged.
 */
export async function handler(event: AiGenerateEvent): Promise<ApiGatewayHttpResponse> {
  try {
    const identity = requireIdentity(event);
    parseJsonBody(event.body, AiDesignRequestSchema);
    logInfo('ai.generate_pattern.stub', { groupCount: identity.groups.length });

    return jsonResponse(503, {
      error: {
        code: 'NOT_DEPLOYED',
        message: 'AWS Bedrock model integration is not deployed yet.',
      },
    });
  } catch (err) {
    logError('ai.generate_pattern.failed', {
      error: err instanceof Error ? err.name : 'UnknownError',
    });
    return errorResponse(err);
  }
}
