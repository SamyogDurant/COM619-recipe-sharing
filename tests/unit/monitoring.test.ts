// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { describe, expect, it } from "vitest";
import { toPrometheusText } from "@/server/monitoring";
import { appVersion } from "@/lib/version";

describe("toPrometheusText", () => {
  it("writes HELP and TYPE once per metric, then the value", () => {
    const text = toPrometheusText([
      { name: "forkful_database_up", help: "Database reachable.", type: "gauge", value: 1 },
    ]);
    expect(text).toBe(
      "# HELP forkful_database_up Database reachable.\n# TYPE forkful_database_up gauge\nforkful_database_up 1\n",
    );
  });

  it("formats labels and escapes quotes, backslashes and newlines", () => {
    const text = toPrometheusText([
      { name: "forkful_build_info", help: "Build.", type: "gauge", value: 1, labels: { version: 'a"b\\c\nd' } },
    ]);
    expect(text).toContain('forkful_build_info{version="a\\"b\\\\c\\nd"} 1');
  });

  it("describes a metric only once when it has several samples", () => {
    const text = toPrometheusText([
      { name: "forkful_recipes", help: "Recipes.", type: "gauge", value: 3, labels: { visibility: "public" } },
      { name: "forkful_recipes", help: "Recipes.", type: "gauge", value: 1, labels: { visibility: "private" } },
    ]);
    expect(text.match(/# HELP/g)).toHaveLength(1);
    expect(text).toContain('forkful_recipes{visibility="private"} 1');
  });
});

describe("appVersion", () => {
  it("uses the short Vercel commit when deployed", () => {
    expect(appVersion({ VERCEL_GIT_COMMIT_SHA: "0e46d0e1234567" })).toBe("0e46d0e");
  });

  it("reports 'local' when not on Vercel", () => {
    expect(appVersion({})).toBe("local");
  });
});
