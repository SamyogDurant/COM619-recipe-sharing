// SPDX-License-Identifier: Apache-2.0
import { and, asc, eq, or } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { comments, recipes, users } from "@/db/schema";
import { AppError } from "./errors";

const inputSchema = z.strictObject({
  body: z.string().trim().min(1).max(1000),
});
function parseBody(input: unknown) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success)
    throw new AppError(
      "VALIDATION_ERROR",
      "Enter a comment with 1–1000 characters.",
    );
  return parsed.data.body;
}

function visible(id: string, viewerId: string | null) {
  if (!z.uuid().safeParse(id).success)
    throw new AppError("NOT_FOUND", "Recipe not found.");
  return and(
    eq(recipes.id, id),
    or(
      eq(recipes.visibility, "public"),
      viewerId ? eq(recipes.authorId, viewerId) : undefined,
    ),
  );
}

export async function listComments(
  db: Db,
  recipeId: string,
  viewerId: string | null,
) {
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      username: users.username,
      authorId: comments.authorId,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
    })
    .from(recipes)
    .leftJoin(comments, eq(recipes.id, comments.recipeId))
    .leftJoin(users, eq(comments.authorId, users.id))
    .where(visible(recipeId, viewerId))
    .orderBy(asc(comments.createdAt), asc(comments.id));
  if (!rows.length) throw new AppError("NOT_FOUND", "Recipe not found.");
  // An accessible recipe without comments produces one empty row from the left join.
  return rows.flatMap(
    ({ id, body, username, authorId, createdAt, updatedAt }) =>
      id && body && username
        ? [
            {
              id,
              body,
              username,
              createdAt,
              updatedAt,
              isOwner: authorId === viewerId,
            },
          ]
        : [],
  );
}

export async function addComment(
  db: Db,
  recipeId: string,
  authorId: string,
  input: unknown,
) {
  const body = parseBody(input);
  return db.transaction(async (tx) => {
    const [recipe] = await tx
      .select({ id: recipes.id })
      .from(recipes)
      .where(visible(recipeId, authorId))
      .for("share");
    if (!recipe) throw new AppError("NOT_FOUND", "Recipe not found.");
    const [row] = await tx
      .insert(comments)
      .values({ recipeId, authorId, body })
      .returning();
    return row;
  });
}

export async function changeComment(
  db: Db,
  id: string,
  viewerId: string,
  action: { type: "delete" } | { type: "edit"; input: unknown },
) {
  if (!z.uuid().safeParse(id).success)
    throw new AppError("NOT_FOUND", "Comment not found.");
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        authorId: comments.authorId,
        visibility: recipes.visibility,
        recipeOwner: recipes.authorId,
      })
      .from(comments)
      .innerJoin(recipes, eq(recipes.id, comments.recipeId))
      .where(eq(comments.id, id))
      .for("update");
    if (!row || (row.visibility === "private" && row.recipeOwner !== viewerId))
      throw new AppError("NOT_FOUND", "Comment not found.");
    if (row.authorId !== viewerId)
      throw new AppError("FORBIDDEN", "You can only change your own comments.");
    const own = and(eq(comments.id, id), eq(comments.authorId, viewerId));
    if (action.type === "delete") {
      await tx.delete(comments).where(own);
      return null;
    }
    const [updated] = await tx
      .update(comments)
      .set({ body: parseBody(action.input) })
      .where(own)
      .returning();
    return updated;
  });
}
