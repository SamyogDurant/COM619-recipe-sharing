// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkDatabase, createPgliteDatabase, type Database } from "@/db/client";

// Each test file gets its own throwaway in-memory Postgres (PGlite), so tests never share data.
describe("database connection", () => {
  let database: Database;

  beforeAll(async () => {
    database = createPgliteDatabase();
    await database.migrate();
  });

  afterAll(async () => {
    await database.close();
  });

  it("uses the PGlite driver in tests", () => {
    expect(database.driver).toBe("pglite");
  });

  it("answers a health-check query", async () => {
    const result = await checkDatabase(database.db);
    expect(result.ok).toBe(true);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("can apply migrations more than once without failing", async () => {
    await expect(database.migrate()).resolves.toBeUndefined();
  });

  it("reports a failed check instead of throwing when the database is closed", async () => {
    const closed = createPgliteDatabase();
    await closed.close();
    const result = await checkDatabase(closed.db);
    expect(result.ok).toBe(false);
  });
});
