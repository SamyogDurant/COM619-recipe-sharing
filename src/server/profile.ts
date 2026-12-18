// SPDX-License-Identifier: Apache-2.0
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { images, recipes, users } from "@/db/schema";
import { AppError } from "./errors";

const fields = {
  username: users.username,
  displayName: users.displayName,
  bio: users.bio,
  avatarImageId: users.avatarImageId,
};
const settings = { ...fields, theme: users.theme, units: users.units };
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null);
const changes = z
  .strictObject({
    displayName: text(60),
    bio: text(500),
    avatarImageId: z.uuid().nullable(),
    theme: z.enum(["system", "light", "dark"]),
    units: z.enum(["metric", "imperial"]),
  })
  .partial();

export async function getSettings(db: Db, userId: string) {
  const [row] = await db
    .select(settings)
    .from(users)
    .where(eq(users.id, userId));
  if (!row) throw new AppError("NOT_FOUND", "Account not found.");
  return row;
}

export async function updateProfile(db: Db, userId: string, input: unknown) {
  const result = changes.safeParse(input);
  if (!result.success || !Object.keys(result.data).length)
    throw new AppError(
      "VALIDATION_ERROR",
      "Check the profile fields and preferences.",
    );
  const avatar = result.data.avatarImageId;
  if (avatar) {
    const [owned] = await db
      .select({ id: images.id })
      .from(images)
      .where(and(eq(images.id, avatar), eq(images.ownerId, userId)));
    if (!owned)
      throw new AppError("FORBIDDEN", "Please upload your own picture.");
    const [hidden] = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(
        and(eq(recipes.imageId, avatar), eq(recipes.visibility, "private")),
      )
      .limit(1);
    if (hidden)
      throw new AppError(
        "FORBIDDEN",
        "Upload a separate picture for your public profile.",
      );
  }
  const [row] = await db
    .update(users)
    .set(result.data)
    .where(eq(users.id, userId))
    .returning(settings);
  if (!row) throw new AppError("NOT_FOUND", "Account not found.");
  return row;
}

export async function publicProfile(db: Db, username: string) {
  const [row] = await db
    .select({ id: users.id, ...fields })
    .from(users)
    .where(eq(users.username, username.toLowerCase()));
  if (!row) throw new AppError("NOT_FOUND", "Profile not found.");
  const { id, ...profile } = row;
  const items = await db
    .select({ id: recipes.id, title: recipes.title })
    .from(recipes)
    .where(and(eq(recipes.authorId, id), eq(recipes.visibility, "public")))
    .orderBy(desc(recipes.createdAt));
  return { ...profile, recipes: items };
}
