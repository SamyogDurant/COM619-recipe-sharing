// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

// Applies pending migrations to whichever database getDatabase() picks:
// Neon when DATABASE_URL is set, otherwise the local PGlite database in ./.pglite.
// Run with `npm run db:migrate` (also runs automatically before `npm run dev`).

import { hasMigrations } from "../src/db/client";
import { getDatabase } from "../src/db";

async function main() {
  const database = getDatabase();
  if (!hasMigrations()) {
    console.log(`[migrate] No migrations yet (${database.driver}). Nothing to do.`);
  } else {
    await database.migrate();
    console.log(`[migrate] Database is up to date (${database.driver}).`);
  }
  await database.close();
}

main().catch((error) => {
  console.error("[migrate] Failed:", error);
  process.exit(1);
});
