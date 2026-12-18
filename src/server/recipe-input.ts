// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { z } from "zod";

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(min).max(max).optional(),
  );

export const ingredientSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.string().trim().max(30).nullish(),
  unit: z.string().trim().max(20).nullish(),
});

export const recipeInputSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  description: z.string().trim().max(2000).nullish(),
  visibility: z.enum(["public", "private"]).default("public"),
  servings: optionalInt(1, 100),
  prepMinutes: optionalInt(0, 1440),
  cookMinutes: optionalInt(0, 1440),
  ingredients: z.array(ingredientSchema).min(1, "Add at least one ingredient.").max(50),
  steps: z.array(z.string().trim().min(1).max(1000)).min(1, "Add at least one step.").max(50),
  imageId: z.uuid().nullish(),
});

export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;

const UNITS = "g|kg|mg|ml|l|tsp|tbsp|cups?|fl oz|oz|lb|pinch|cloves?|pieces?";
const INGREDIENT_LINE = new RegExp(`^(\\d+(?:[.,/]\\d+)?|\\d+ \\d/\\d)\\s*(${UNITS})?\\s+(.+)$`, "i");

/** "200 g flour" -> { quantity: "200", unit: "g", name: "flour" }; "salt" -> { name: "salt" }. */
export function parseIngredientLine(line: string): Ingredient {
  const text = line.trim();
  const match = INGREDIENT_LINE.exec(text);
  if (!match) return { name: text, quantity: null, unit: null };
  return { quantity: match[1], unit: match[2]?.toLowerCase() ?? null, name: match[3].trim() };
}

/** Splits a textarea into non-empty trimmed lines. */
export function toLines(value: unknown): string[] {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}
