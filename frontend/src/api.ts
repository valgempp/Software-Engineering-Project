import { client } from './api/generated/client.gen';
import { getLabs, getModelBySlug, getRankings } from './api/generated/sdk.gen';

// Same origin as the page, so requests go through the Vite proxy instead of a cross-origin call
// to the API port. Absolute because `Request` rejects relative URLs outside the browser (tests).
client.setConfig({ baseUrl: window.location.origin });

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly apiMessage: string | null,
  ) {
    super(`API request failed with status ${status}`);
  }
}

export function extractErrorMessage(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'string'
  ) {
    return body.error;
  }

  return null;
}

export async function fetchJson<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  if (path === '/news') {
    const response = await fetch('/api/news', { signal });
    if (!response.ok) {
      throw new ApiError(response.status, null);
    }
    return (await response.json()) as T;
  }
  if (path.startsWith('/rankings?')) {
    const rawType = new URLSearchParams(path.slice('/rankings?'.length)).get(
      'type',
    );
    const type =
      rawType === 'community' || rawType === 'benchmark' ? rawType : undefined;

    const result = await getRankings({
      query: type ? { type } : undefined,
      signal,
    });

    if (result.error !== undefined) {
      throw new ApiError(
        result.response?.status ?? 0,
        extractErrorMessage(result.error),
      );
    }

    return result.data as T;
  }
  if (path === '/labs') {
    const result = await getLabs({ signal });

    if (result.error !== undefined) {
      throw new ApiError(
        result.response?.status ?? 0,
        extractErrorMessage(result.error),
      );
    }

    return result.data as T;
  }

  if (path.startsWith('/models/')) {
    const slug = decodeURIComponent(path.slice('/models/'.length));

    const result = await getModelBySlug({
      path: { slug },
      signal,
    });

    if (result.error !== undefined) {
      throw new ApiError(
        result.response?.status ?? 0,
        extractErrorMessage(result.error),
      );
    }

    return result.data as T;
  }

  throw new Error(`Unsupported API path: ${path}`);
}
