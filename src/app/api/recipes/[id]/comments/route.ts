// SPDX-License-Identifier: Apache-2.0
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { addComment, listComments } from "@/server/comments";
import { AppError, errorResponse } from "@/server/errors";
type Context = RouteContext<"/api/recipes/[id]/comments">;

export async function GET(_request: Request, ctx: Context) {
  try {
    const user = await getCurrentUser();
    const rows = await listComments(
      getDb(),
      (await ctx.params).id,
      user?.id ?? null,
    );
    return Response.json(rows, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request, ctx: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new AppError("UNAUTHENTICATED", "Sign in to comment.");
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      throw new AppError("VALIDATION_ERROR", "Expected JSON.");
    const comment = await addComment(
      getDb(),
      (await ctx.params).id,
      user.id,
      await request.json().catch(() => null),
    );
    return Response.json(comment, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
