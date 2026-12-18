// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { setFavourite } from "@/server/recipes";

async function handle(ctx: RouteContext<"/api/recipes/[id]/favourite">, value: boolean) {
  try {
    const { id } = await ctx.params;
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to favourite recipes.");
    return Response.json(await setFavourite(getDb(), user.id, id, value));
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/recipes/:id/favourite  sets the favourite; repeating it changes nothing
export async function PUT(_request: Request, ctx: RouteContext<"/api/recipes/[id]/favourite">) {
  return handle(ctx, true);
}

// DELETE /api/recipes/:id/favourite  clears the favourite
export async function DELETE(_request: Request, ctx: RouteContext<"/api/recipes/[id]/favourite">) {
  return handle(ctx, false);
}
