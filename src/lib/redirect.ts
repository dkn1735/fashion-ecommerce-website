/**
 * A post-auth destination from untrusted input (`?next=`). Only same-site
 * paths are allowed, so `//host` and `/\host` can't become open redirects.
 * Without a valid `next` (signing in from the Sign in / Create account
 * pages directly), people land on the homepage.
 */
export function safeRedirect(next: unknown, fallback = "/") {
  if (
    typeof next !== "string" ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return fallback;
  }
  return next;
}
