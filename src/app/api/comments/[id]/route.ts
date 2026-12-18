// SPDX-License-Identifier: Apache-2.0
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { changeComment } from "@/server/comments";
import { AppError, errorResponse } from "@/server/errors";
type Context = RouteContext<"/api/comments/[id]">;
async function modify(request: Request, ctx: Context) {
  try {
    const user = await getCurrentUser();
    if (!user)
      throw new AppError("UNAUTHENTICATED", "Sign in to change a comment.");
    const row = await changeComment(
      getDb(),
      (await ctx.params).id,
      user.id,
      request.method === "DELETE"
        ? { type: "delete" }
        : { type: "edit", input: await request.json().catch(() => null) },
    );
    return row ? Response.json(row) : new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
export { modify as PATCH, modify as DELETE };
