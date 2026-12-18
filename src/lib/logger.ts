// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import pino from "pino";
import { appVersion } from "./version";

/**
 * Structured JSON logger. Every line is one JSON object with a level, ISO timestamp,
 * service, environment and version, so logs can be searched and filtered in Vercel's
 * log viewer. Sensitive fields are redacted so passwords and cookies never reach the logs.
 *
 * Usage: logger.info({ recipeId }, "recipe created");  logger.error({ err }, "save failed");
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info"),
  base: {
    service: "forkful",
    env: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
    version: appVersion(),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ["password", "*.password", "passwordHash", "*.passwordHash", "cookie", "*.cookie"],
    censor: "[redacted]",
  },
});
