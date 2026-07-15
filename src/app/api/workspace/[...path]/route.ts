import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const url = new URL(request.url);
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => { query[key] = value; });

  const response = await proxyToBackend(`/api/workspace/${path.join('/')}`, {
    method: request.method,
    body: request.method === 'GET' ? undefined : await request.json().catch(() => undefined),
    query: Object.keys(query).length > 0 ? query : undefined,
  });

  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });
}

export { handler as GET, handler as POST, handler as DELETE };
