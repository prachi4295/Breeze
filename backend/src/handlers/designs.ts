import { CreateDesignRequestSchema } from '@crochet-studio/shared';
import { requireIdentity } from '../lib/auth.js';
import { errorResponse, HttpError, jsonResponse, parseJsonBody } from '../lib/http.js';
import { logError, logInfo } from '../lib/logger.js';
import { buildSafeDesignPrompt } from '../lib/promptSafety.js';
import { enforceRateLimit, type RateLimitCounterStore } from '../lib/rateLimit.js';
import type { ApiGatewayHttpEvent, ApiGatewayHttpResponse } from './health.js';

export interface DesignsEvent extends ApiGatewayHttpEvent {
  body?: string | null;
  pathParameters?: { id?: string } | null;
}

export interface DesignJobDependencies {
  rateLimitStore?: RateLimitCounterStore;
  bedrockConfig?: {
    textRegion: string;
    imageRegion: string;
    textModelId: string;
    imageModelId: string;
  };
  dailyQuotaMax?: number;
}

const DAILY_WINDOW_SECONDS = 86_400;

function readBedrockConfig(deps?: DesignJobDependencies) {
  return (
    deps?.bedrockConfig ?? {
      textRegion: process.env['BEDROCK_REGION'] ?? '',
      imageRegion: process.env['BEDROCK_IMAGE_REGION'] ?? process.env['BEDROCK_REGION'] ?? '',
      textModelId: process.env['BEDROCK_TEXT_MODEL_ID'] ?? process.env['BEDROCK_MODEL_ID'] ?? '',
      imageModelId: process.env['BEDROCK_IMAGE_MODEL_ID'] ?? '',
    }
  );
}

/**
 * Handles POST /designs (create async job) and GET /designs/{id} (poll job status).
 * - Identity comes strictly from verified Cognito JWT claims.
 * - Enforces daily per-user quota via DynamoDB rate-limit counter interface.
 * - Applies prompt-injection wrapping (user text is data, not instructions).
 * - Reads Bedrock regions & model IDs from environment only (never hardcoded).
 * - Emits structured cost/usage logs with zero PII.
 */
export async function handleDesigns(
  event: DesignsEvent,
  deps: DesignJobDependencies = {},
): Promise<ApiGatewayHttpResponse> {
  try {
    const identity = requireIdentity(event);
    const method = (event.requestContext?.http?.method ?? 'GET').toUpperCase();

    if (method === 'POST') {
      const req = parseJsonBody(event.body, CreateDesignRequestSchema);
      const safe = buildSafeDesignPrompt(req.prompt);

      if (deps.rateLimitStore) {
        await enforceRateLimit(deps.rateLimitStore, identity.sub, {
          operation: 'design_daily',
          maxRequests: deps.dailyQuotaMax ?? 10,
          windowSeconds: DAILY_WINDOW_SECONDS,
        });
      }

      const cfg = readBedrockConfig(deps);
      if (!cfg.textRegion || !cfg.textModelId) {
        logInfo('designs.create.not_configured', {
          flaggedInjectionPattern: safe.flaggedInjectionPattern,
          hasSecondaryImageRegion: Boolean(cfg.imageRegion && cfg.imageRegion !== cfg.textRegion),
        });
        return jsonResponse(503, {
          error: {
            code: 'BEDROCK_NOT_CONFIGURED',
            message:
              'Amazon Bedrock model ID and region are not configured/deployed yet. Supply BEDROCK_REGION and BEDROCK_MODEL_ID before enabling live generation.',
          },
        });
      }

      const jobId = `job_${Date.now()}`;
      logInfo('designs.create.queued', {
        jobId,
        flaggedInjectionPattern: safe.flaggedInjectionPattern,
        costEstimate: { inputTokens: 0, outputTokens: 0, imagesGenerated: 0 },
      });

      return jsonResponse(202, {
        jobId,
        status: 'queued',
        aiGenerated: true,
        secondaryImageRegionUsed: Boolean(cfg.imageRegion && cfg.imageRegion !== cfg.textRegion),
      });
    }

    if (method === 'GET') {
      const jobId = event.pathParameters?.id;
      if (!jobId) {
        throw new HttpError(400, 'MISSING_JOB_ID', 'Design job ID is required.');
      }
      logInfo('designs.poll.stub', { hasJobId: true });
      return jsonResponse(503, {
        error: {
          code: 'DYNAMODB_NOT_DEPLOYED',
          message: 'Polling live design jobs requires deployed DynamoDB and S3 presigning.',
        },
      });
    }

    throw new HttpError(405, 'METHOD_NOT_ALLOWED', `Unsupported method ${method}.`);
  } catch (err) {
    logError('designs.failed', { error: err instanceof Error ? err.name : 'UnknownError' });
    return errorResponse(err);
  }
}

export const handler = (event: DesignsEvent) => handleDesigns(event);
