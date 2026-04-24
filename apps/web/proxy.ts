import { NextResponse, type NextRequest } from "next/server";

/**
 * Public pages are fully static right now - no auth gating.
 * Only `/login` and `/signup` are wired to real auth flows, and those
 * pages handle their own session logic. We keep this proxy in place so
 * future protected surfaces (admin / superadmin) can be re-gated here,
 * but for now it is a no-op for every matched path.
 */
export function proxy(_request: NextRequest) {
  return NextResponse.next();
}

/**
 * Intentionally empty matcher: nothing is gated at the edge while the
 * frontend flow is being designed. Re-add route patterns here when real
 * protected surfaces (e.g. "/admin/:path*") come online.
 */
export const config = {
  matcher: ["/__proxy_disabled__"],
};
