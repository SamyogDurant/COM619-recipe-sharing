// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { listFavourites } from "@/server/recipes";

// GET /api/me/favourites  the signed-in user's favourite recipes
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to see your favourites.");
    return Response.json({ items: await listFavourites(getDb(), user.id) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
