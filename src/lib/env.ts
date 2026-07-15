/**
 * env.ts — Centralised environment validation for the Next.js frontend.
 *
 * Import this module wherever you need an env var. It validates at import time
 * in production and surfaces a clear error instead of a cryptic undefined crash.
 */

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value && process.env.NODE_ENV === 'production') {
    throw new Error(
      `[env] Missing required environment variable: ${name}. ` +
        `Add it to your .env.local or deployment configuration.`
    );
  }
  return value ?? '';
}

/** Server-only environment (never sent to the browser). */
export const serverEnv = {
  /** Secret used to sign/verify JWT tokens. Must match the backend JWT_SECRET. */
  jwtSecret: requireEnv(
    'JWT_SECRET',
    'super-secret-dev-key-for-nextjs-dashboard-scaffold'
  ),

  /**
   * Internal URL of the FastAPI backend, used for server-side proxying.
   * Checks BACKEND_URL first (server-only), then falls back to
   * NEXT_PUBLIC_BACKEND_URL (what .env.local exposes) for convenience in dev.
   */
  backendUrl:
    requireEnv('BACKEND_URL', '') ||
    requireEnv('NEXT_PUBLIC_BACKEND_URL', 'http://127.0.0.1:8000'),
} as const;

/** Public environment (safe to expose to the browser via NEXT_PUBLIC_ prefix). */
export const publicEnv = {
  /** Application name shown in titles / meta tags. */
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Thedal AI',

  /** The public-facing backend URL (optional, used for client-side direct calls). */
  backendUrl:
    process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://127.0.0.1:8000',
} as const;
