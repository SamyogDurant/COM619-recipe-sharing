// SPDX-License-Identifier: Apache-2.0
import { expect, it } from "vitest";
import { measurement } from "@/lib/measurements";
import { parseIngredientLine } from "@/server/recipe-input";
it("converts decimal or fractional ingredient amounts in both directions", () => {
  expect(measurement("200", "g", "imperial")).toBe("7.05 oz");
  expect(measurement("1 1/2", "lb", "metric")).toBe("680.39 g");
  expect(measurement("0,5", "l", "imperial")).toBe("17.6 fl oz");
  expect(measurement("1/2", "fl oz", "metric")).toBe("14.21 ml");
  expect(parseIngredientLine("4 fl oz milk")).toMatchObject({
    unit: "fl oz",
    name: "milk",
  });
});
it("leaves free text, counts and invalid quantities alone", () => {
  expect(measurement("1/0", "g", "imperial")).toBe("1/0 g");
  expect(measurement("1", "tsp", "metric")).toBe("1 tsp");
  expect(measurement("3", null, "metric")).toBe("3");
  expect(measurement("200", "g", null)).toBe("200 g");
});
