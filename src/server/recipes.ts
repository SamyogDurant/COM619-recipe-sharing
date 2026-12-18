// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import type { Db } from "@/db/client";
import { images, recipeIngredients, recipeSteps, recipes, users } from "@/db/schema";
import { logger } from "@/lib/logger";
import { AppError } from "./errors";
import { recipeInputSchema } from "./recipe-input";

export const PAGE_SIZE = 12;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RecipeSummary = {
  id: string;
  title: string;
  description: string | null;
  imageId: string | null;
  authorUsername: string;
  authorDisplayName: string | null;
  createdAt: Date;
};

/** Public recipes, newest first, optionally filtered by a search term on title or description. */
export async function listPublicRecipes(
  db: Db,
  options: { q?: string; page?: number } = {},
): Promise<{ items: RecipeSummary[]; page: number; pageSize: number; total: number }> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const q = options.q?.trim().slice(0, 100);
  const pattern = q ? `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  const where = and(
    eq(recipes.visibility, "public"),
    pattern ? or(ilike(recipes.title, pattern), ilike(recipes.description, pattern)) : undefined,
  );

  const [items, [{ total }]] = await Promise.all([
    db
      .select({
        id: recipes.id,
        title: recipes.title,
        description: recipes.description,
        imageId: recipes.imageId,
        authorUsername: users.username,
        authorDisplayName: users.displayName,
        createdAt: recipes.createdAt,
      })
      .from(recipes)
      .innerJoin(users, eq(users.id, recipes.authorId))
      .where(where)
      .orderBy(desc(recipes.createdAt), desc(recipes.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(recipes).where(where),
  ]);

  return { items, page, pageSize: PAGE_SIZE, total };
}

export type OwnRecipeSummary = RecipeSummary & { visibility: "public" | "private" };

/** All of one author's recipes, public and private, newest first. Only call this for the signed-in author. */
export async function listRecipesByAuthor(db: Db, authorId: string, limit = 50): Promise<OwnRecipeSummary[]> {
  return db
    .select({
      id: recipes.id,
      title: recipes.title,
      description: recipes.description,
      imageId: recipes.imageId,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      createdAt: recipes.createdAt,
      visibility: recipes.visibility,
    })
    .from(recipes)
    .innerJoin(users, eq(users.id, recipes.authorId))
    .where(eq(recipes.authorId, authorId))
    .orderBy(desc(recipes.createdAt), desc(recipes.id))
    .limit(limit);
}

export type RecipeDetail = RecipeSummary & {
  authorId: string;
  visibility: "public" | "private";
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredients: { name: string; quantity: string | null; unit: string | null }[];
  steps: string[];
  isAuthor: boolean;
};

/** A recipe, or null if it does not exist or is private and the viewer is not its author. */
export async function getRecipe(db: Db, id: string, viewerId: string | null): Promise<RecipeDetail | null> {
  if (!UUID.test(id)) return null;
  const [recipe] = await db
    .select({
      id: recipes.id,
      title: recipes.title,
      description: recipes.description,
      imageId: recipes.imageId,
      authorId: recipes.authorId,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      visibility: recipes.visibility,
      servings: recipes.servings,
      prepMinutes: recipes.prepMinutes,
      cookMinutes: recipes.cookMinutes,
      createdAt: recipes.createdAt,
    })
    .from(recipes)
    .innerJoin(users, eq(users.id, recipes.authorId))
    .where(eq(recipes.id, id));

  if (!recipe) return null;
  const isAuthor = recipe.authorId === viewerId;
  if (recipe.visibility === "private" && !isAuthor) return null;

  const [ingredients, steps] = await Promise.all([
    db
      .select({ name: recipeIngredients.name, quantity: recipeIngredients.quantity, unit: recipeIngredients.unit })
      .from(recipeIngredients)
      .where(eq(recipeIngredients.recipeId, id))
      .orderBy(asc(recipeIngredients.position)),
    db
      .select({ instruction: recipeSteps.instruction })
      .from(recipeSteps)
      .where(eq(recipeSteps.recipeId, id))
      .orderBy(asc(recipeSteps.position)),
  ]);

  return { ...recipe, ingredients, steps: steps.map((s) => s.instruction), isAuthor };
}

/** Validates the input and saves the recipe with its ingredients and steps in one transaction. */
export async function createRecipe(db: Db, authorId: string, input: unknown): Promise<{ id: string }> {
  const parsed = recipeInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid recipe.", parsed.error.issues);
  }
  const data = parsed.data;

  if (data.imageId) {
    const [image] = await db
      .select({ ownerId: images.ownerId })
      .from(images)
      .where(eq(images.id, data.imageId));
    if (!image || image.ownerId !== authorId) {
      throw new AppError("VALIDATION_ERROR", "You can only attach images you uploaded.");
    }
  }

  const id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(recipes)
      .values({
        authorId,
        title: data.title,
        description: data.description || null,
        visibility: data.visibility,
        servings: data.servings ?? null,
        prepMinutes: data.prepMinutes ?? null,
        cookMinutes: data.cookMinutes ?? null,
        imageId: data.imageId ?? null,
      })
      .returning({ id: recipes.id });

    await tx.insert(recipeIngredients).values(
      data.ingredients.map((ing, i) => ({
        recipeId: row.id,
        position: i + 1,
        name: ing.name,
        quantity: ing.quantity || null,
        unit: ing.unit || null,
      })),
    );
    await tx
      .insert(recipeSteps)
      .values(data.steps.map((instruction, i) => ({ recipeId: row.id, position: i + 1, instruction })));
    return row.id;
  });

  logger.info({ recipeId: id, authorId, visibility: data.visibility }, "recipe created");
  return { id };
}
