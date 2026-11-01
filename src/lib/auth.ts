import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { siteConfig } from "@/config/site";
import { db } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";

const DAY = 60 * 60 * 24;

/**
 * Better Auth server instance. `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`
 * come from the environment. Pages and actions check sessions through
 * `@/lib/session`, not by calling this directly.
 */
export const auth = betterAuth({
  appName: siteConfig.name,
  // Shares the app's Drizzle pool (capped at 3 for the Supabase pooler).
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      // `input: false`: sign-up requests can't choose their own role.
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false,
      },
    },
  },
  session: {
    // Rolling 30-day sessions, stored in the database; refreshed daily on use.
    expiresIn: 30 * DAY,
    updateAge: DAY,
  },
  // Must stay last: lets server actions set the session cookie.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
