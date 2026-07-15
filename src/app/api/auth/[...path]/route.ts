import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

async function handler(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const apiPath = `/api/auth/${path.join('/')}`;

  const response = await proxyToBackend(apiPath, {
    method: request.method,
    body: request.method === 'GET' ? undefined : await request.json().catch(() => undefined),
  });

  const text = await response.text();
  const nextResponse = new NextResponse(text, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });

  // Forward Set-Cookie for login/logout
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) {
    nextResponse.headers.set('set-cookie', setCookie);
  }

  return nextResponse;
}

export { handler as GET, handler as POST, handler as DELETE };
