import { createAuthClient } from "better-auth/react";

/**
 * Browser client for the /api/auth endpoints (same origin, so no baseURL).
 * Used by the sign-in, sign-up and sign-out controls, and by the header to
 * display the signed-in state. Access checks never use it: those read the
 * session on the server through `@/lib/session`.
 */
export const authClient = createAuthClient();
