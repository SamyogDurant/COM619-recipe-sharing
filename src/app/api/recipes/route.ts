// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import type { NextRequest } from "next/server";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { createRecipe, listPublicRecipes } from "@/server/recipes";

// GET /api/recipes?q=&page=  public recipes, 12 per page
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const result = await listPublicRecipes(getDb(), {
    q: params.get("q") ?? undefined,
    page: Number(params.get("page") ?? 1) || 1,
  });
  return Response.json(result);
}

// POST /api/recipes  create a recipe (signed-in users only)
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to create a recipe.");
    const body = await request.json().catch(() => {
      throw new AppError("VALIDATION_ERROR", "The request body must be JSON.");
    });
    const { id } = await createRecipe(getDb(), user.id, body);
    return Response.json({ id }, { status: 201, headers: { Location: `/api/recipes/${id}` } });
  } catch (error) {
    return errorResponse(error);
  }
}
