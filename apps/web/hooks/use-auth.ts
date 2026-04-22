"use client";

import { authClient } from "@/lib/auth-client";

/**
 * Client-side auth hook. Thin wrapper over better-auth's useSession that
 * exposes a flat, app-friendly shape: user, session, status flags, signOut.
 *
 * For server components, use `auth.api.getSession({ headers })` from
 * `@/lib/auth` instead — this hook is client-only.
 */
export function useAuth() {
  const { data, isPending, error, refetch } = authClient.useSession();

  return {
    session: data?.session ?? null,
    user: data?.user ?? null,
    isAuthenticated: Boolean(data?.user),
    isPending,
    error,
    refetch,
    signOut: authClient.signOut,
  };
}
