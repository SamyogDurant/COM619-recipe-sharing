// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPgliteDatabase, type Database } from "@/db/client";
import { buildHealthReport, collectMetrics, toPrometheusText } from "@/server/monitoring";

describe("monitoring against a real database", () => {
  let database: Database;

  beforeAll(async () => {
    database = createPgliteDatabase();
    await database.migrate();
  });

  afterAll(async () => {
    await database.close();
  });

  it("reports healthy when the database answers", async () => {
    const report = await buildHealthReport(database.db, new Date("2026-12-18T12:00:00Z"));
    expect(report).toMatchObject({ status: "ok", db: "up", timestamp: "2026-12-18T12:00:00.000Z" });
    expect(report.dbLatencyMs).toBeGreaterThanOrEqual(0);
  });

  it("reports degraded when the database is unreachable", async () => {
    const broken = createPgliteDatabase();
    await broken.close();
    const report = await buildHealthReport(broken.db);
    expect(report).toMatchObject({ status: "degraded", db: "down" });
  });

  it("exposes database_up = 1 in the metrics output", async () => {
    const text = toPrometheusText(await collectMetrics(database.db));
    expect(text).toMatch(/^forkful_database_up 1$/m);
    expect(text).toContain("# TYPE process_uptime_seconds gauge");
  });
});
