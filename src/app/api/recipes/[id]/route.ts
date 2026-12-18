// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { getRecipe } from "@/server/recipes";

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
