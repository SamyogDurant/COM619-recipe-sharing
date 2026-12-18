// SPDX-License-Identifier: Apache-2.0
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/server/errors";
import { updateProfile } from "@/server/profile";

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Please sign in.");
    return Response.json(
      await updateProfile(
        getDb(),
        user.id,
        await request.json().catch(() => null),
      ),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
