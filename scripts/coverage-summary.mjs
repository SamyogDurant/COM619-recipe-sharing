// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

// Writes the coverage totals as a table in the GitHub Actions job summary.
import { appendFileSync, readFileSync } from "node:fs";

const total = JSON.parse(readFileSync("coverage/coverage-summary.json", "utf8")).total;
const rows = ["lines", "statements", "functions", "branches"].map(
  (key) => `| ${key} | ${total[key].pct}% | ${total[key].covered}/${total[key].total} |`,
);
const table = ["### Test coverage", "", "| Metric | Coverage | Covered |", "|---|---|---|", ...rows, ""].join("\n");

console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + "\n");
