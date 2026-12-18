// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { connection } from "next/server";
import { getDb } from "@/db";
import { logger } from "@/lib/logger";
import { buildHealthReport } from "@/server/monitoring";

// GET /api/health: used by the scheduled monitoring workflow and after every deployment.
export async function GET() {
  await connection(); // always run at request time, never serve a cached result
  const report = await buildHealthReport(getDb());

  if (report.status === "ok") {
    logger.info({ dbLatencyMs: report.dbLatencyMs }, "health check passed");
  } else {
    logger.error({ dbLatencyMs: report.dbLatencyMs }, "health check failed: database unreachable");
  }

  return Response.json(report, {
    status: report.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
