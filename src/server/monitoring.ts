// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { checkDatabase, type Db } from "@/db/client";
import { appVersion } from "@/lib/version";

export type HealthReport = {
  status: "ok" | "degraded";
  db: "up" | "down";
  dbLatencyMs: number;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
};

/** Used by GET /api/health. "degraded" (HTTP 503) means the app is running but the database is not reachable. */
export async function buildHealthReport(db: Db, now: Date = new Date()): Promise<HealthReport> {
  const check = await checkDatabase(db);
  return {
    status: check.ok ? "ok" : "degraded",
    db: check.ok ? "up" : "down",
    dbLatencyMs: check.latencyMs,
    version: appVersion(),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: now.toISOString(),
  };
}

export type MetricSample = {
  name: string;
  help: string;
  type: "gauge" | "counter";
  value: number;
  labels?: Record<string, string>;
};

/** Collects the metrics served by GET /api/metrics. New metrics (e.g. recipe counts) are added here. */
export async function collectMetrics(db: Db): Promise<MetricSample[]> {
  const check = await checkDatabase(db);
  const memory = process.memoryUsage();
  return [
    { name: "forkful_build_info", help: "Build information; the value is always 1.", type: "gauge", value: 1, labels: { version: appVersion() } },
    { name: "forkful_database_up", help: "1 if the database answered a query, otherwise 0.", type: "gauge", value: check.ok ? 1 : 0 },
    { name: "forkful_database_latency_ms", help: "Time taken by the database health query in milliseconds.", type: "gauge", value: check.latencyMs },
    { name: "process_uptime_seconds", help: "Seconds since this server instance started.", type: "gauge", value: Math.round(process.uptime()) },
    { name: "process_resident_memory_bytes", help: "Resident memory size in bytes.", type: "gauge", value: memory.rss },
    { name: "nodejs_heap_used_bytes", help: "Node.js heap memory in use in bytes.", type: "gauge", value: memory.heapUsed },
  ];
}

function escapeLabel(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

/** Formats samples in the Prometheus text exposition format, so any Prometheus-compatible tool can scrape them. */
export function toPrometheusText(samples: MetricSample[]): string {
  const lines: string[] = [];
  const described = new Set<string>();
  for (const sample of samples) {
    if (!described.has(sample.name)) {
      lines.push(`# HELP ${sample.name} ${sample.help}`, `# TYPE ${sample.name} ${sample.type}`);
      described.add(sample.name);
    }
    const labels = sample.labels
      ? `{${Object.entries(sample.labels)
          .map(([key, value]) => `${key}="${escapeLabel(value)}"`)
          .join(",")}}`
      : "";
    lines.push(`${sample.name}${labels} ${sample.value}`);
  }
  return lines.join("\n") + "\n";
}
