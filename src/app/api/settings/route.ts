import { NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

export async function GET() {
  const response = await proxyToBackend('/api/settings');
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') || 'application/json',
    },
  });
}
