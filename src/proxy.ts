import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate for signed-in areas: no session cookie → sign-in page.
 * It only checks that the cookie exists (no database call), so it is not
 * protection on its own. Pages and actions verify the session with
 * `requireUser()` / `requireAdmin()` from `@/lib/session`.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  // No `?next=`: after signing in, people land on the homepage.
  return NextResponse.redirect(new URL("/sign-in", request.url));
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*"],
};
