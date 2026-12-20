import { appConfig } from '@/config/env';

/**
 * Lightweight HTTP client for the AWS API Gateway HTTP API adapter.
 * Attaches Cognito JWT Bearer token when provided.
 * Never fabricates URLs or silently falls back to mock data.
 */
export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    idToken?: string | null;
  } = {},
): Promise<T> {
  if (!appConfig.apiBaseUrl) {
    throw new Error(
      'VITE_API_BASE_URL is not configured. Deploy crochet-studio-dev (Phase 7) or set VITE_DEMO_MODE=true.',
    );
  }

  const url = `${appConfig.apiBaseUrl.replace(/\/$/, '')}${path}`;
  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };

  if (options.idToken) {
    headers['authorization'] = `Bearer ${options.idToken}`;
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`API ${response.status}: ${text || response.statusText}`);
  }

  return (await response.json()) as T;
}
