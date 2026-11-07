import "server-only";

import type { Pool } from "pg";

import { connectDb, createPool } from "./client";

/*
 * Reuse one pool across hot reloads in development. Only the pool: the Drizzle
 * client must be rebuilt, because it holds the schema it was created with, and
 * a cached one wouldn't know about tables added since the server started.
 */
const globalForDb = globalThis as unknown as { pool?: Pool };

const pool = globalForDb.pool ?? createPool();

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = connectDb(pool);
