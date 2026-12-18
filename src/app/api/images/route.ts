// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { saveImage } from "@/server/images";

// POST /api/images  multipart form with a "file" field; returns { id } to attach to a recipe
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to upload images.");
    const form = await request.formData().catch(() => {
      throw new AppError("VALIDATION_ERROR", "Send the image as multipart/form-data.");
    });
    const file = form.get("file");
    if (!(file instanceof File)) throw new AppError("VALIDATION_ERROR", 'Add the image in a "file" field.');
    const { id } = await saveImage(getDb(), user.id, new Uint8Array(await file.arrayBuffer()));
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
