// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { setLike } from "@/server/recipes";

async function handle(ctx: RouteContext<"/api/recipes/[id]/like">, value: boolean) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to like recipes.");
    return Response.json(await setLike(getDb(), user.id, id, value));
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/recipes/:id/like  sets the like; repeating it changes nothing
export async function PUT(_request: Request, ctx: RouteContext<"/api/recipes/[id]/like">) {
  return handle(ctx, true);
}

// DELETE /api/recipes/:id/like  clears the like
export async function DELETE(_request: Request, ctx: RouteContext<"/api/recipes/[id]/like">) {
  return handle(ctx, false);
}
