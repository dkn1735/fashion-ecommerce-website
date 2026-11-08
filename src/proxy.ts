import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate for the account area: no session cookie → sign-in page.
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
  // Not /admin: admin pages host Server Actions, which POST to the page URL,
  // and a redirect from here reaches the action client as an unreadable
  // response. `requireAdmin()` sends signed-out visitors to sign-in instead.
  matcher: ["/account/:path*"],
};
