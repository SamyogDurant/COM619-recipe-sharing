// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { deleteRecipe, getRecipe, updateRecipe } from "@/server/recipes";

// GET /api/recipes/:id  private recipes return 404 to everyone except their author
export async function GET(_request: Request, ctx: RouteContext<"/api/recipes/[id]">) {
  const { id } = await ctx.params;
  const viewer = await getCurrentUser();
  const recipe = await getRecipe(getDb(), id, viewer?.id ?? null);
  if (!recipe) return errorResponse(new AppError("NOT_FOUND", "Recipe not found."));
  return Response.json(recipe, {
    headers: { "Cache-Control": recipe.visibility === "private" ? "private, no-store" : "no-store" },
  });
}

// PATCH /api/recipes/:id  replaces the recipe; only its author may (others get 404)
export async function PATCH(request: Request, ctx: RouteContext<"/api/recipes/[id]">) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to edit a recipe.");
    const body = await request.json().catch(() => {
      throw new AppError("VALIDATION_ERROR", "The request body must be JSON.");
    });
    await updateRecipe(getDb(), user.id, id, body);
    return Response.json(await getRecipe(getDb(), id, user.id));
  } catch (error) {
    return errorResponse(error);
  }
}

// DELETE /api/recipes/:id  only its author may (others get 404)
export async function DELETE(_request: Request, ctx: RouteContext<"/api/recipes/[id]">) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to delete a recipe.");
    await deleteRecipe(getDb(), user.id, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
