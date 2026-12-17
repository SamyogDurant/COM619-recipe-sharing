// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { defineConfig } from "drizzle-kit";

// `npm run db:generate` compares the schema with previous migrations and writes
// a new SQL migration into ./drizzle. Review that SQL in the pull request.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
});
