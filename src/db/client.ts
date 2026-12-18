// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { existsSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";
import * as schema from "./schema";

export type Schema = typeof schema;

/** The query interface shared by both drivers. Application code only uses this type. */
export type Db = PgDatabase<PgQueryResultHKT, Schema>;

export type Driver = "postgres" | "pglite";

export interface Database {
  db: Db;
  driver: Driver;
  /** Applies any migrations in ./drizzle that have not been applied yet. */
  migrate(): Promise<void>;
  close(): Promise<void>;
}

export const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

/** True once `npm run db:generate` has produced at least one migration. */
export function hasMigrations(folder = MIGRATIONS_FOLDER): boolean {
  return existsSync(path.join(folder, "meta", "_journal.json"));
}

/**
 * Production and preview deployments get DATABASE_URL from the Neon integration on Vercel.
 * Without it (local development and tests) we fall back to PGlite, so nobody needs to
 * install PostgreSQL or Docker. See docs/architecture.md, section 3.
 */
export function selectDriver(env: { DATABASE_URL?: string }): Driver {
  return env.DATABASE_URL && env.DATABASE_URL.trim() !== "" ? "postgres" : "pglite";
}

export function createPostgresDatabase(connectionString: string): Database {
  const pool = new Pool({ connectionString, max: 5 });
  const db = drizzlePostgres({ client: pool, schema });
  return {
    db: db as unknown as Db,
    driver: "postgres",
    async migrate() {
      if (hasMigrations()) await migratePostgres(db, { migrationsFolder: MIGRATIONS_FOLDER });
    },
    close: () => pool.end(),
  };
}

/** `dataDir` keeps data on disk between restarts; leave it out for a throwaway in-memory database. */
export function createPgliteDatabase(dataDir?: string): Database {
  const client = dataDir ? new PGlite(dataDir) : new PGlite();
  const db = drizzlePglite({ client, schema });
  return {
    db: db as unknown as Db,
    driver: "pglite",
    async migrate() {
      if (hasMigrations()) await migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER });
    },
    close: () => client.close(),
  };
}

/** Runs a trivial query and reports how long it took. Used by tests and, later, /api/health. */
export async function checkDatabase(db: Db): Promise<{ ok: boolean; latencyMs: number }> {
  const started = performance.now();
  try {
    await db.execute(sql`select 1`);
    return { ok: true, latencyMs: Math.round(performance.now() - started) };
  } catch {
    return { ok: false, latencyMs: Math.round(performance.now() - started) };
  }
}
