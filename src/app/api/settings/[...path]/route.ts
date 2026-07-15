import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const response = await proxyToBackend(`/api/settings/${path.join('/')}`, {
    method: request.method,
    body: request.method === 'GET' ? undefined : await request.json(),
  });
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });
}

export { handler as GET, handler as PUT, handler as POST };
