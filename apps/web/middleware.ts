import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic edge auth gate. Checks presence of the better-auth session
 * cookie and redirects unauthenticated users to /login with ?next=.
 *
 * This is NOT a security boundary — it only checks cookie presence, not
 * validity. Server components under these routes MUST still call
 * `auth.api.getSession({ headers })` and redirect if the session is
 * missing or expired. The middleware just avoids a flash of protected UI
 * for signed-out users.
 */
export function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (sessionCookie) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  const next = request.nextUrl.pathname + request.nextUrl.search;
  loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/account/:path*", "/orders/:path*"],
};
