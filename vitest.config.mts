// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Business logic is measured here; pages and route handlers are covered by the
      // Playwright end-to-end tests in tests/e2e.
      include: ["src/server/**/*.ts", "src/db/**/*.ts", "src/lib/**/*.ts"],
      reporter: ["text", "html", "json-summary"],
      // CI fails if coverage drops below these levels.
      thresholds: { lines: 80, functions: 75, branches: 75, statements: 80 },
    },
  },
});
