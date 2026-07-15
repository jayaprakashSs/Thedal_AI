/** auth.ts — Shared authentication types used across frontend. */

export interface User {
  id: string;
  email: string;
  name?: string | null;
  createdAt: string;
}

export interface TokenPayload {
  userId: string;
  email: string;
  name?: string | null;
}

export interface AuthResponse {
  message: string;
  user: User;
}
