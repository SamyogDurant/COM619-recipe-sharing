// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { connection } from "next/server";
import { getDb } from "@/db";
import { collectMetrics, toPrometheusText } from "@/server/monitoring";

// GET /api/metrics: basic application metrics in Prometheus text format.
export async function GET() {
  await connection();
  const samples = await collectMetrics(getDb());
  return new Response(toPrometheusText(samples), {
    headers: {
      "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
