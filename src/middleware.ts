import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const { pathname } = request.nextUrl;

  // Health check — always allow, no auth required
  if (pathname === '/api/health') {
    return NextResponse.next();
  }

  const isProtectedRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/workspace');
  const isProtectedApiRoute =
    pathname.startsWith('/api/dashboard') ||
    pathname.startsWith('/api/ai') ||
    pathname.startsWith('/api/project') ||
    pathname.startsWith('/api/workspace') ||
    pathname.startsWith('/api/analytics');
  const isAuthRoute = pathname.startsWith('/auth');

  if (isProtectedRoute && !token) {
    const loginUrl = new URL('/auth', request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtectedApiRoute && !token) {
    return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (isAuthRoute && token) {
    const dashboardUrl = new URL('/workspace', request.url); // Default redirected home is now Workspace
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/workspace/:path*',
    '/api/dashboard/:path*',
    '/api/ai/:path*',
    '/api/project/:path*',
    '/api/workspace/:path*',
    '/api/analytics/:path*',
    '/auth',
    '/api/health',
  ],
};
