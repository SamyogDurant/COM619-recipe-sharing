// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { describe, expect, it } from "vitest";
import { detectImageType } from "@/server/images";
import { parseIngredientLine, recipeInputSchema, toLines } from "@/server/recipe-input";

describe("parseIngredientLine", () => {
  it.each([
    ["200 g flour", { quantity: "200", unit: "g", name: "flour" }],
    ["2 eggs", { quantity: "2", unit: null, name: "eggs" }],
    ["1.5 TBSP olive oil", { quantity: "1.5", unit: "tbsp", name: "olive oil" }],
    ["1/2 cup milk", { quantity: "1/2", unit: "cup", name: "milk" }],
    ["salt and pepper", { quantity: null, unit: null, name: "salt and pepper" }],
  ])("parses %j", (line, expected) => {
    expect(parseIngredientLine(line)).toEqual(expected);
  });
});

describe("toLines", () => {
  it("drops blank lines and trims whitespace", () => {
    expect(toLines("  a \r\n\n b\n")).toEqual(["a", "b"]);
  });
});

describe("recipeInputSchema", () => {
  const valid = { title: "Pancakes", ingredients: [{ name: "flour" }], steps: ["Mix"] };

  it("accepts a minimal recipe and defaults to public", () => {
    expect(recipeInputSchema.parse(valid).visibility).toBe("public");
  });

  it("turns empty number fields into undefined", () => {
    expect(recipeInputSchema.parse({ ...valid, servings: "" }).servings).toBeUndefined();
    expect(recipeInputSchema.parse({ ...valid, servings: "4" }).servings).toBe(4);
  });

  it.each([
    ["a short title", { ...valid, title: "Hi" }],
    ["no ingredients", { ...valid, ingredients: [] }],
    ["no steps", { ...valid, steps: [] }],
    ["too many servings", { ...valid, servings: 500 }],
  ])("rejects %s", (_name, input) => {
    expect(recipeInputSchema.safeParse(input).success).toBe(false);
  });
});

describe("detectImageType", () => {
  it("recognises JPEG, PNG and WebP by their first bytes", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
  });

  it("rejects anything else, whatever the file is called", () => {
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});
