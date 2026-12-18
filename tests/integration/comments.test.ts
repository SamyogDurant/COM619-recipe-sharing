// SPDX-License-Identifier: Apache-2.0
import { afterAll, beforeAll, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createPgliteDatabase } from "@/db/client";
import { users, recipes, comments } from "@/db/schema";
import { addComment, listComments, changeComment } from "@/server/comments";
const database = createPgliteDatabase();
const db = database.db;
let alice: string, bob: string;
async function create() {
  const [recipe] = await db
    .insert(recipes)
    .values({ title: "Chips", authorId: alice })
    .returning();
  return recipe.id;
}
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
it("lists oldest first and lets only the commenter edit and delete", async () => {
  const id = await create();
  expect(await listComments(db, id, null)).toEqual([]);
  const first = await addComment(db, id, bob, { body: " A " });
  await addComment(db, id, alice, { body: "B" });
  expect(
    (await listComments(db, id, bob)).map((c) => [c.body, c.isOwner]),
  ).toEqual([
    ["A", true],
    ["B", false],
  ]);
  await expect(
    changeComment(db, first.id, alice, {
      type: "edit",
      input: { body: "Oops" },
    }),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    changeComment(db, first.id, alice, { type: "delete" }),
  ).rejects.toMatchObject({ status: 403 });
  await changeComment(db, first.id, bob, {
    type: "edit",
    input: { body: "Edited" },
  });
  expect((await listComments(db, id, null))[0]).toMatchObject({
    body: "Edited",
    isOwner: false,
  });
  await changeComment(db, first.id, bob, { type: "delete" });
  expect(await listComments(db, id, null)).toHaveLength(1);
  await expect(
    changeComment(db, first.id, bob, { type: "delete" }),
  ).rejects.toMatchObject({ status: 404 });
});
it("rechecks visibility after a recipe turns private and cascades deletes", async () => {
  const id = await create();
  const comment = await addComment(db, id, bob, { body: "Nice!" });
  await db
    .update(recipes)
    .set({ visibility: "private" })
    .where(eq(recipes.id, id));
  for (const user of [null, bob])
    await expect(listComments(db, id, user)).rejects.toMatchObject({
      status: 404,
    });
  await expect(
    addComment(db, id, bob, { body: "Another" }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    changeComment(db, comment.id, bob, { type: "delete" }),
  ).rejects.toMatchObject({ status: 404 });
  await addComment(db, id, alice, { body: "Thanks" });
  expect(await listComments(db, id, alice)).toHaveLength(2);
  await db.delete(recipes).where(eq(recipes.id, id));
  expect(
    await db.select().from(comments).where(eq(comments.recipeId, id)),
  ).toEqual([]);
});
it("rejects invalid input, author spoofing and malformed IDs", async () => {
  const id = await create();
  for (const input of [
    { body: "   " },
    { body: "x".repeat(1001) },
    { body: "Hi", authorId: alice },
  ])
    await expect(addComment(db, id, bob, input)).rejects.toMatchObject({
      status: 400,
    });
  await expect(listComments(db, "bad", alice)).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    changeComment(db, "bad", alice, { type: "delete" }),
  ).rejects.toMatchObject({ status: 404 });
});
