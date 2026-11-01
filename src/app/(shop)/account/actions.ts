"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

/*
 * Sign-in and sign-up deliberately go through the auth client
 * (`@/lib/auth-client`) instead of server actions: Better Auth only applies
 * its rate limiter to HTTP requests to /api/auth, not to `auth.api.*` calls.
 */

export async function signOut() {
  // Deletes the session row and clears the cookie; harmless if already signed out.
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
