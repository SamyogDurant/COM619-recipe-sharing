// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import {
  createPgliteDatabase,
  createPostgresDatabase,
  selectDriver,
  type Database,
  type Db,
} from "./client";

export type { Database, Db } from "./client";

// Keep one connection per server process. Storing it on globalThis stops Next.js
// hot reloading from opening a new connection on every code change in development.
const globalForDb = globalThis as unknown as { forkfulDatabase?: Database };

/** The single shared database connection. The connection is only opened on first use. */
export function getDatabase(): Database {
  if (!globalForDb.forkfulDatabase) {
    globalForDb.forkfulDatabase =
      selectDriver({ DATABASE_URL: process.env.DATABASE_URL }) === "postgres"
        ? createPostgresDatabase(process.env.DATABASE_URL!)
        : createPgliteDatabase(process.env.PGLITE_DIR ?? ".pglite");
  }
  return globalForDb.forkfulDatabase;
}

/** Shortcut for queries: `const rows = await getDb().select().from(recipes)`. */
export function getDb(): Db {
  return getDatabase().db;
}
