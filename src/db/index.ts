import "server-only";

import { createDb, type Database } from "./client";

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { db?: Database };

export const db = globalForDb.db ?? createDb().db;

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
