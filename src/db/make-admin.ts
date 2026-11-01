/**
 * Grants or revokes the admin role for an existing account.
 *   npm run auth:make-admin -- someone@example.com
 *   npm run auth:make-admin -- someone@example.com --revoke
 * The user must sign up first. The change applies on their next request.
 */

import { loadEnvConfig } from "@next/env";
import { eq } from "drizzle-orm";

import { createDb } from "./client";
import { users } from "./schema";

loadEnvConfig(process.cwd());

async function main() {
  const args = process.argv.slice(2);
  const email = args
    .find((arg) => !arg.startsWith("--"))
    ?.trim()
    .toLowerCase();
  const role = args.includes("--revoke") ? "customer" : "admin";

  if (!email) {
    throw new Error("Usage: npm run auth:make-admin -- <email> [--revoke]");
  }

  const { db, pool } = createDb();
  try {
    const updated = await db
      .update(users)
      .set({ role })
      .where(eq(users.email, email))
      .returning({ email: users.email, role: users.role });

    if (updated.length === 0) {
      throw new Error(`No user with email ${email}. Sign up first.`);
    }
    console.log(`${updated[0].email} is now ${updated[0].role}.`);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
