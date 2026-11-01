import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

/**
 * Drizzle client without the `server-only` guard, so scripts (seed) can use it.
 * App code imports `@/db` instead.
 */
export function createDb(url = process.env.DATABASE_URL) {
  if (!url) {
    throw new Error("DATABASE_URL is not set. See .env.example.");
  }
  // Keep the pool small: the Supabase session pooler allows few connections,
  // and `next build` opens one pool per worker.
  const pool = new Pool({ connectionString: url, max: 3 });
  return { pool, db: drizzle(pool, { schema, casing: "snake_case" }) };
}

export type Database = ReturnType<typeof createDb>["db"];
