"use client";

import { authClient } from "@/lib/auth-client";
import { signOut } from "@/lib/sign-out";

/**
 * Client-side auth hook. Thin wrapper over better-auth's useSession that
 * exposes a flat, app-friendly shape: user, session, status flags, signOut.
 *
 * For server components, use `getServerSessionSafely(...)` from
 * `@/lib/safe-auth` instead; this hook is client-only.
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
    signOut,
  };
}
