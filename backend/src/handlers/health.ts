import { CURRENCY_CODE } from '@crochet-studio/shared';
import { logInfo } from '../lib/logger.js';

export interface ApiGatewayHttpEvent {
  requestContext?: {
    http?: {
      method?: string;
      path?: string;
    };
    authorizer?: {
      jwt?: {
        claims?: Record<string, string | undefined>;
      };
    };
  };
}

export interface ApiGatewayHttpResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

/**
 * Public GET /health handler.
 * Emits structured JSON log with zero PII.
 */
export async function handler(_event: ApiGatewayHttpEvent): Promise<ApiGatewayHttpResponse> {
  logInfo('health.check', { status: 'ok' });
  return {
    statusCode: 200,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
    },
    body: JSON.stringify({
      status: 'ok',
      service: 'crochet-studio-api',
      currency: CURRENCY_CODE,
    }),
  };
}
