import { createAuthClient } from "better-auth/react";

/**
 * Browser client for the /api/auth endpoints (same origin, so no baseURL).
 * Used only by the sign-in and sign-up forms; everything else reads the
 * session on the server through `@/lib/session`.
 */
export const authClient = createAuthClient();
