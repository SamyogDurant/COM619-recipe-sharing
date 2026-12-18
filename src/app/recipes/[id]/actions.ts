// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { AppError } from "@/server/errors";
import { saveImage } from "@/server/images";
import { recipeInputSchema } from "@/server/recipe-input";
import { deleteRecipe, setFavourite, setLike, updateRecipe } from "@/server/recipes";
import { readRecipeForm, type FormState } from "../new/actions";

// Every action checks the signed-in user itself: Server Actions are public endpoints.

export async function updateRecipeAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const db = getDb();
  const input = await readRecipeForm(formData);
  const check = recipeInputSchema.safeParse(input);
  if (!check.success) return { error: check.error.issues[0]?.message ?? "Please check the form." };

  try {
    const photo = formData.get("photo");
    let imageId: string | null = null;
    if (photo instanceof File && photo.size > 0) {
      imageId = (await saveImage(db, user.id, new Uint8Array(await photo.arrayBuffer()))).id;
    }
    await updateRecipe(db, user.id, id, { ...input, imageId });
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    logger.error({ err: error }, "update recipe failed");
    return { error: "Something went wrong saving your changes. Please try again." };
  }
  redirect(`/recipes/${id}`);
}

export async function deleteRecipeAction(id: string): Promise<void> {
  const user = await requireUser();
  await deleteRecipe(getDb(), user.id, id);
  redirect("/");
}

export async function setLikeAction(id: string, liked: boolean): Promise<void> {
  const user = await requireUser();
  await setLike(getDb(), user.id, id, liked);
  revalidatePath(`/recipes/${id}`);
}

export async function setFavouriteAction(id: string, favourited: boolean): Promise<void> {
  const user = await requireUser();
  await setFavourite(getDb(), user.id, id, favourited);
  revalidatePath(`/recipes/${id}`);
}
