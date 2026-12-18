// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { getImageForViewer } from "@/server/images";

// GET /api/images/:id  the image bytes; images on private recipes return 404 to non-owners
export async function GET(_request: Request, ctx: RouteContext<"/api/images/[id]">) {
  const { id } = await ctx.params;
  const viewer = await getCurrentUser();
  const image = await getImageForViewer(getDb(), id, viewer?.id ?? null);
  if (!image) return errorResponse(new AppError("NOT_FOUND", "Image not found."));
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": image.isPublic ? "public, max-age=86400, immutable" : "private, no-store",
    },
  });
}
