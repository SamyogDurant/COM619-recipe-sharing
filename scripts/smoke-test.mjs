// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

// Synthetic monitoring: checks that a deployed Forkful site is up and working.
// Usage: node scripts/smoke-test.mjs https://com-619-recipe-sharing.vercel.app
// Exits with code 1 if any check fails, which fails the GitHub Actions run and emails the team.

const baseUrl = (process.argv[2] ?? process.env.TARGET_URL ?? "").replace(/\/$/, "");
if (!baseUrl) {
  console.error("Usage: node scripts/smoke-test.mjs <base-url>");
  process.exit(2);
}

const SLOW_MS = 3000;

const checks = [
  {
    name: "Home page loads",
    path: "/",
    verify: async (res) => {
      const html = await res.text();
      if (!html.includes("Forkful")) throw new Error("page does not contain 'Forkful'");
    },
  },
  {
    name: "Health API reports ok",
    path: "/api/health",
    verify: async (res) => {
      const body = await res.json();
      if (body.status !== "ok" || body.db !== "up") throw new Error(`status=${body.status}, db=${body.db}`);
      return `db ${body.dbLatencyMs} ms, version ${body.version}`;
    },
  },
  {
    name: "Metrics API exposes database metric",
    path: "/api/metrics",
    verify: async (res) => {
      const text = await res.text();
      if (!/^forkful_database_up 1$/m.test(text)) throw new Error("forkful_database_up is not 1");
    },
  },
];

async function runCheck(check) {
  // Retry up to 3 times so a cold start on the free tier does not cause a false alarm.
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const started = Date.now();
    try {
      const res = await fetch(baseUrl + check.path, { redirect: "follow", signal: AbortSignal.timeout(15000) });
      const ms = Date.now() - started;
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      const detail = (await check.verify(res)) ?? "";
      return { ...check, ok: true, ms, detail: ms > SLOW_MS ? `${detail} (slow)`.trim() : detail, attempt };
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 2000));
    }
  }
  return { ...check, ok: false, ms: null, detail: String(lastError?.message ?? lastError), attempt: 3 };
}

const results = [];
for (const check of checks) results.push(await runCheck(check));

const rows = results.map(
  (r) => `| ${r.ok ? "✅" : "❌"} | ${r.name} | \`${r.path}\` | ${r.ms ?? "-"} | ${r.detail} |`,
);
const summary = [
  `### Smoke test: ${baseUrl}`,
  "",
  "| | Check | Path | Time (ms) | Detail |",
  "|---|---|---|---|---|",
  ...rows,
  "",
].join("\n");

console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n");
}

const failed = results.filter((r) => !r.ok);
if (failed.length > 0) {
  console.error(`${failed.length} check(s) failed.`);
  process.exit(1);
}
console.log("All checks passed.");
