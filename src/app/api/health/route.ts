import { NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/backend';

export async function GET() {
  try {
    const response = await proxyToBackend('/api/health');
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Backend unreachable' },
      { status: 503 }
    );
  }
}
