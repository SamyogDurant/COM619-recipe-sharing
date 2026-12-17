// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { describe, expect, it } from "vitest";
import { selectDriver } from "@/db/client";

describe("selectDriver", () => {
  it("uses Postgres (Neon) when DATABASE_URL is set", () => {
    expect(selectDriver({ DATABASE_URL: "postgres://user:pass@host/db" })).toBe("postgres");
  });

  it("falls back to PGlite when DATABASE_URL is missing", () => {
    expect(selectDriver({})).toBe("pglite");
  });

  it("treats an empty or blank DATABASE_URL as missing", () => {
    expect(selectDriver({ DATABASE_URL: "" })).toBe("pglite");
    expect(selectDriver({ DATABASE_URL: "   " })).toBe("pglite");
  });
});
