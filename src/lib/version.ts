// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

/** Short git commit of the running deployment (set by Vercel), or "local" in development. */
export function appVersion(
  env: { VERCEL_GIT_COMMIT_SHA?: string } = { VERCEL_GIT_COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA },
): string {
  return env.VERCEL_GIT_COMMIT_SHA ? env.VERCEL_GIT_COMMIT_SHA.slice(0, 7) : "local";
}
