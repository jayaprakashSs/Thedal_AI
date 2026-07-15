/**
 * backend.ts — Server-side proxy utility for forwarding Next.js route handler
 * requests to the FastAPI backend.
 *
 * Features:
 *  - Forwards auth_token cookie automatically
 *  - 10-second timeout with one automatic retry on 503
 *  - Query-string passthrough
 *  - Streaming-aware: `streamFromBackend()` returns the raw Response for SSE
 */

import { cookies } from 'next/headers';
import { serverEnv } from './env';

type ProxyOptions = {
  method?: string;
  body?: unknown;
  /** Additional headers to forward. */
  headers?: Record<string, string>;
  /** Query params to append to the URL. */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Timeout in ms. Defaults to 10 000. */
  timeoutMs?: number;
};

const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 1;

function buildUrl(
  path: string,
  query?: ProxyOptions['query']
): string {
  const base = `${serverEnv.backendUrl}${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

async function getAuthCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get('auth_token')?.value;
}

/**
 * Forward a request to the FastAPI backend and return the raw `Response`.
 * Automatically injects the auth cookie and handles timeouts + retries.
 */
export async function proxyToBackend(
  path: string,
  options: ProxyOptions = {}
): Promise<Response> {
  const {
    method = 'GET',
    body,
    headers: extraHeaders = {},
    query,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const authToken = await getAuthCookie();
  const url = buildUrl(path, query);

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(authToken ? { Cookie: `auth_token=${authToken}` } : {}),
    ...extraHeaders,
  };

  const requestInit: RequestInit = {
    method,
    headers: requestHeaders,
    cache: 'no-store',
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...requestInit,
        signal: controller.signal,
      });

      clearTimeout(timer);

      // Retry on 503 (service unavailable) once
      if (response.status === 503 && attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }

      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;

      if (
        err instanceof Error &&
        (err.name === 'AbortError' || attempt >= MAX_RETRIES)
      ) {
        break;
      }

      await new Promise((r) => setTimeout(r, 500));
    }
  }

  throw lastError ?? new Error(`Proxy request to ${path} failed`);
}

/**
 * Forward a streaming request to the FastAPI backend.
 * Returns the raw `Response` so the route handler can pipe it directly
 * to the client using `new NextResponse(response.body, ...)`.
 */
export async function streamFromBackend(
  path: string,
  options: Omit<ProxyOptions, 'timeoutMs'> = {}
): Promise<Response> {
  const { method = 'POST', body, headers: extraHeaders = {}, query } = options;

  const authToken = await getAuthCookie();
  const url = buildUrl(path, query);

  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(authToken ? { Cookie: `auth_token=${authToken}` } : {}),
      ...extraHeaders,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    // No timeout for streaming — stream can be long
  });

  return response;
}
