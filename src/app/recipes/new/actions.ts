// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { AppError } from "@/server/errors";
import { saveImage } from "@/server/images";
import { parseIngredientLine, recipeInputSchema, toLines } from "@/server/recipe-input";
import { createRecipe } from "@/server/recipes";

export type FormState = { error: string | null };

/** Reads the recipe form into the shape the recipe service validates. */
export async function readRecipeForm(formData: FormData) {
  return {
    title: formData.get("title"),
    description: formData.get("description"),
    visibility: formData.get("visibility") === "private" ? "private" : "public",
    servings: formData.get("servings"),
    prepMinutes: formData.get("prepMinutes"),
    cookMinutes: formData.get("cookMinutes"),
    ingredients: toLines(formData.get("ingredients")).map(parseIngredientLine),
    steps: toLines(formData.get("steps")),
  };
}

export async function createRecipeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  // Server Actions are public endpoints, so check the user inside the action itself.
  const user = await requireUser();
  const db = getDb();
  const input = await readRecipeForm(formData);

  // Validate before storing a photo, so a rejected form does not leave an unused image behind.
  const check = recipeInputSchema.safeParse(input);
  if (!check.success) return { error: check.error.issues[0]?.message ?? "Please check the form." };

  let id: string;
  try {
    const photo = formData.get("photo");
    let imageId: string | null = null;
    if (photo instanceof File && photo.size > 0) {
      imageId = (await saveImage(db, user.id, new Uint8Array(await photo.arrayBuffer()))).id;
    }
    ({ id } = await createRecipe(db, user.id, { ...input, imageId }));
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    logger.error({ err: error }, "create recipe failed");
    return { error: "Something went wrong saving your recipe. Please try again." };
  }

  redirect(`/recipes/${id}`);
}
