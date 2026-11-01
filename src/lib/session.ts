import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

/**
 * The data access layer for auth. Call `requireUser()` / `requireAdmin()` at
 * the top of every protected page and server action. Layouts don't re-run on
 * client navigation, and `src/proxy.ts` only checks that a cookie exists,
 * so neither counts as protection.
 */

/** The current session, or null. Validated against the database once per request. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/** Where to send someone who needs to sign in, coming back to `returnTo`. */
export function signInHref(returnTo: string) {
  return `/sign-in?next=${encodeURIComponent(returnTo)}`;
}

/** The signed-in session, or a redirect to sign-in that returns to `returnTo`. */
export async function requireUser(returnTo: string) {
  const session = await getSession();
  if (!session) redirect(signInHref(returnTo));
  return session;
}

/** An admin session. Signed-out users go to sign-in. Everyone else gets a 404, so admin routes stay unadvertised. */
export async function requireAdmin(returnTo = "/admin") {
  const session = await requireUser(returnTo);
  if (session.user.role !== "admin") notFound();
  return session;
}
