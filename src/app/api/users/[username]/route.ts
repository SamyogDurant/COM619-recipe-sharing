// SPDX-License-Identifier: Apache-2.0
import { getDb } from "@/db";
import { errorResponse } from "@/server/errors";
import { publicProfile } from "@/server/profile";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/users/[username]">,
) {
  try {
    return Response.json(
      await publicProfile(getDb(), (await ctx.params).username),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
