// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Do not generate AGENTS.md instruction files during `next dev`.
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  // Database drivers load native/WebAssembly files at runtime, so Next.js must not bundle them.
  serverExternalPackages: ["@electric-sql/pglite", "pg", "pino"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
