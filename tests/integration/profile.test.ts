// SPDX-License-Identifier: Apache-2.0
import { afterAll, beforeAll, expect, it } from "vitest";
import { createPgliteDatabase } from "@/db/client";
import { users, recipes, images } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSettings, publicProfile, updateProfile } from "@/server/profile";
import { saveImage, getImageForViewer } from "@/server/images";
const database = createPgliteDatabase();
const db = database.db;
let alice: string, bob: string;
beforeAll(async () => {
  await database.migrate();
  const rows = await db
    .insert(users)
    .values(
      ["alice", "bob"].map((username) => ({
        username,
        email: username + "@example.invalid",
        passwordHash: "!",
      })),
    )
    .returning();
  alice = rows[0].id;
  bob = rows[1].id;
}, 30000);
afterAll(() => database.close());
it("persists settings and only exposes public content", async () => {
  await db.insert(recipes).values([
    { title: "Pie", authorId: alice },
    { title: "Cake", authorId: alice, visibility: "private" },
  ]);
  await updateProfile(db, alice, {
    displayName: " Ali ",
    bio: " Hello ",
    theme: "dark",
    units: "imperial",
  });
  expect(await getSettings(db, alice)).toMatchObject({
    displayName: "Ali",
    bio: "Hello",
    theme: "dark",
    units: "imperial",
  });
  expect(await publicProfile(db, "Alice")).toEqual({
    username: "alice",
    displayName: "Ali",
    bio: "Hello",
    avatarImageId: null,
    recipes: [{ title: "Pie", id: expect.any(String) }],
  });
  await expect(publicProfile(db, "nobody")).rejects.toMatchObject({
    status: 404,
  });
});
it("rejects invalid settings and fields belonging to auth", async () => {
  for (const input of [
    { email: "x" },
    { theme: "auto" },
    { units: "unknown" },
    { bio: "a".repeat(501) },
    {},
  ])
    await expect(updateProfile(db, alice, input)).rejects.toMatchObject({
      status: 400,
    });
});
it("protects ownership and unlinks removed pictures", async () => {
  const { id } = await saveImage(db, alice, new Uint8Array([255, 216, 255, 0]));
  await expect(
    updateProfile(db, bob, { avatarImageId: id }),
  ).rejects.toMatchObject({ status: 403 });
  await updateProfile(db, alice, { avatarImageId: id });
  expect(await getImageForViewer(db, id, null)).toMatchObject({
    isPublic: true,
  });
  await updateProfile(db, alice, { avatarImageId: null });
  expect(await getImageForViewer(db, id, null)).toBeNull();
  await db
    .insert(recipes)
    .values({
      title: "Secret",
      authorId: alice,
      imageId: id,
      visibility: "private",
    });
  await expect(
    updateProfile(db, alice, { avatarImageId: id }),
  ).rejects.toMatchObject({ status: 403 });
  await db.delete(images).where(eq(images.id, id));
});
