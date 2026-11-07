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

/** The signed-in session, or a redirect to sign-in (which then leads to the homepage). */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session;
}

/** An admin session. Signed-out users go to sign-in. Everyone else gets a 404, so admin routes stay unadvertised. */
export async function requireAdmin() {
  const session = await requireUser();
  if (session.user.role !== "admin") notFound();
  return session;
}
