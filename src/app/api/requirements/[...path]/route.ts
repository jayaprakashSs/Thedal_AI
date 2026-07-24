import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

/**
 * Wildcard proxy for /api/requirements/* → backend /api/v1/requirements/*
 * Handles: POST /parse, POST /execute/:taskId, GET /:featureRequestId
 */
async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const apiPath = `/api/v1/requirements/${path.join('/')}`;

  let body: unknown;
  if (request.method !== 'GET' && request.method !== 'DELETE') {
    try {
      body = await request.json();
    } catch {
      body = undefined;
    }
  }

  const url = new URL(request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  const response = await proxyToBackend(apiPath, {
    method: request.method,
    body,
    query: Object.keys(query).length > 0 ? query : undefined,
  });

  const text = await response.text();
  return new NextResponse(text || null, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });
}

export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
