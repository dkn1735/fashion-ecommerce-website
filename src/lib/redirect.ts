/**
 * A post-auth destination from untrusted input (`?next=`). Only same-site
 * paths are allowed, so `//host` and `/\host` can't become open redirects.
 */
export function safeRedirect(next: unknown, fallback = "/account") {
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
