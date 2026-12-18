// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import type { Db } from "@/db/client";
import { favourites, images, likes, recipeIngredients, recipeSteps, recipes, users } from "@/db/schema";
import { logger } from "@/lib/logger";
import { AppError } from "./errors";
import { recipeInputSchema, type RecipeInput } from "./recipe-input";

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
  likeCount: number;
  likedByViewer: boolean;
  favouritedByViewer: boolean;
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

  const [ingredients, steps, [likeRow], viewerLike, viewerFavourite] = await Promise.all([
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
    db.select({ n: count() }).from(likes).where(eq(likes.recipeId, id)),
    viewerId
      ? db.select({ x: likes.userId }).from(likes).where(and(eq(likes.recipeId, id), eq(likes.userId, viewerId)))
      : [],
    viewerId
      ? db
          .select({ x: favourites.userId })
          .from(favourites)
          .where(and(eq(favourites.recipeId, id), eq(favourites.userId, viewerId)))
      : [],
  ]);

  return {
    ...recipe,
    ingredients,
    steps: steps.map((s) => s.instruction),
    isAuthor,
    likeCount: Number(likeRow?.n ?? 0),
    likedByViewer: viewerLike.length > 0,
    favouritedByViewer: viewerFavourite.length > 0,
  };
}

async function validateRecipe(db: Db, authorId: string, input: unknown): Promise<RecipeInput> {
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
  return data;
}

function ingredientRows(recipeId: string, data: RecipeInput) {
  return data.ingredients.map((ing, i) => ({
    recipeId,
    position: i + 1,
    name: ing.name,
    quantity: ing.quantity || null,
    unit: ing.unit || null,
  }));
}

function stepRows(recipeId: string, data: RecipeInput) {
  return data.steps.map((instruction, i) => ({ recipeId, position: i + 1, instruction }));
}

/** Validates the input and saves the recipe with its ingredients and steps in one transaction. */
export async function createRecipe(db: Db, authorId: string, input: unknown): Promise<{ id: string }> {
  const data = await validateRecipe(db, authorId, input);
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

    await tx.insert(recipeIngredients).values(ingredientRows(row.id, data));
    await tx.insert(recipeSteps).values(stepRows(row.id, data));
    return row.id;
  });

  logger.info({ recipeId: id, authorId, visibility: data.visibility }, "recipe created");
  return { id };
}

/** Throws NOT_FOUND unless the recipe exists and the user wrote it (other people's recipes look missing). */
async function requireOwnRecipe(db: Db, userId: string, id: string) {
  if (!UUID.test(id)) throw new AppError("NOT_FOUND", "Recipe not found.");
  const [row] = await db
    .select({ authorId: recipes.authorId, imageId: recipes.imageId })
    .from(recipes)
    .where(eq(recipes.id, id));
  if (!row || row.authorId !== userId) throw new AppError("NOT_FOUND", "Recipe not found.");
  return row;
}

/** Replaces a recipe's details, ingredients and steps. Only its author may do this. Keeps the photo unless a new one is given. */
export async function updateRecipe(db: Db, userId: string, id: string, input: unknown): Promise<void> {
  const existing = await requireOwnRecipe(db, userId, id);
  const data = await validateRecipe(db, userId, input);
  await db.transaction(async (tx) => {
    await tx
      .update(recipes)
      .set({
        title: data.title,
        description: data.description || null,
        visibility: data.visibility,
        servings: data.servings ?? null,
        prepMinutes: data.prepMinutes ?? null,
        cookMinutes: data.cookMinutes ?? null,
        imageId: data.imageId ?? existing.imageId,
      })
      .where(eq(recipes.id, id));
    await tx.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, id));
    await tx.delete(recipeSteps).where(eq(recipeSteps.recipeId, id));
    await tx.insert(recipeIngredients).values(ingredientRows(id, data));
    await tx.insert(recipeSteps).values(stepRows(id, data));
  });
  logger.info({ recipeId: id, authorId: userId }, "recipe updated");
}

/** Deletes a recipe (its ingredients, steps, likes and favourites go with it). Only its author may do this. */
export async function deleteRecipe(db: Db, userId: string, id: string): Promise<void> {
  await requireOwnRecipe(db, userId, id);
  await db.delete(recipes).where(eq(recipes.id, id));
  logger.info({ recipeId: id, authorId: userId }, "recipe deleted");
}

/** Likes or unlikes a recipe the user can see. Repeating the same action changes nothing. */
export async function setLike(db: Db, userId: string, id: string, liked: boolean) {
  if (!(await getRecipe(db, id, userId))) throw new AppError("NOT_FOUND", "Recipe not found.");
  if (liked) await db.insert(likes).values({ userId, recipeId: id }).onConflictDoNothing();
  else await db.delete(likes).where(and(eq(likes.userId, userId), eq(likes.recipeId, id)));
  const [row] = await db.select({ n: count() }).from(likes).where(eq(likes.recipeId, id));
  return { liked, likeCount: Number(row?.n ?? 0) };
}

/** Adds a recipe the user can see to their favourites, or removes it. */
export async function setFavourite(db: Db, userId: string, id: string, favourited: boolean) {
  if (!(await getRecipe(db, id, userId))) throw new AppError("NOT_FOUND", "Recipe not found.");
  if (favourited) await db.insert(favourites).values({ userId, recipeId: id }).onConflictDoNothing();
  else await db.delete(favourites).where(and(eq(favourites.userId, userId), eq(favourites.recipeId, id)));
  return { favourited };
}

/** The user's favourites that they can still see (public, or their own), newest first. */
export async function listFavourites(db: Db, userId: string, limit = 50): Promise<RecipeSummary[]> {
  return db
    .select({
      id: recipes.id,
      title: recipes.title,
      description: recipes.description,
      imageId: recipes.imageId,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      createdAt: recipes.createdAt,
    })
    .from(favourites)
    .innerJoin(recipes, eq(recipes.id, favourites.recipeId))
    .innerJoin(users, eq(users.id, recipes.authorId))
    .where(and(eq(favourites.userId, userId), or(eq(recipes.visibility, "public"), eq(recipes.authorId, userId))))
    .orderBy(desc(favourites.createdAt))
    .limit(limit);
}
