import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const { pathname } = request.nextUrl;

  // Define paths that require authentication
  const isProtectedRoute = pathname.startsWith('/dashboard');
  const isProtectedApiRoute = pathname.startsWith('/api/dashboard') || pathname.startsWith('/api/ai');
  
  // Define auth page (login/register)
  const isAuthRoute = pathname.startsWith('/auth');

  if (isProtectedRoute && !token) {
    // Redirect unauthenticated user to auth page
    const loginUrl = new URL('/auth', request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtectedApiRoute && !token) {
    // Return unauthorized for protected APIs
    return new NextResponse(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (isAuthRoute && token) {
    // Redirect authenticated user away from auth page to dashboard
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/dashboard/:path*',
    '/api/ai/:path*',
    '/auth',
  ],
};
