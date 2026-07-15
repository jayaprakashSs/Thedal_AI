import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend, streamFromBackend } from '@/lib/backend';

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const apiPath = `/api/ai/${path.join('/')}`;

  // Streaming: POST to /api/ai/chat returns SSE
  const isChat = path.join('/') === 'chat' && request.method === 'POST';

  if (isChat) {
    let body: unknown;
    try { body = await request.json(); } catch { body = undefined; }

    const response = await streamFromBackend(apiPath, {
      method: 'POST',
      body,
    });

    return new NextResponse(response.body, {
      status: response.status,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      },
    });
  }

  // Non-streaming: standard proxy
  let body: unknown;
  if (request.method !== 'GET' && request.method !== 'DELETE') {
    try { body = await request.json(); } catch { body = undefined; }
  }

  // Pass query params through
  const url = new URL(request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => { query[key] = value; });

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

export {
  handler as GET,
  handler as POST,
  handler as PATCH,
  handler as DELETE,
};
