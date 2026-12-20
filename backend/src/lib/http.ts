import type { z } from 'zod';
import type { ApiGatewayHttpResponse } from '../handlers/health.js';

export const JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
};

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function jsonResponse(statusCode: number, payload: unknown): ApiGatewayHttpResponse {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  };
}

export function errorResponse(err: unknown): ApiGatewayHttpResponse {
  if (err instanceof HttpError) {
    return jsonResponse(err.statusCode, {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
  }
  return jsonResponse(500, {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
}

export function parseJsonBody<TSchema extends z.ZodTypeAny>(
  body: string | null | undefined,
  schema: TSchema,
): z.infer<TSchema> {
  if (!body) {
    throw new HttpError(400, 'MISSING_BODY', 'Request body is required.');
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(body);
  } catch {
    throw new HttpError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }

  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Request body failed validation.', result.error.issues);
  }

  return result.data;
}
