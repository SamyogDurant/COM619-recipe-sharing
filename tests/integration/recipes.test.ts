// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPgliteDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { AppError } from "@/server/errors";
import { getImageForViewer, saveImage } from "@/server/images";
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  listFavourites,
  listPublicRecipes,
  listRecipesByAuthor,
  PAGE_SIZE,
  setFavourite,
  setLike,
  updateRecipe,
} from "@/server/recipes";

const database = createPgliteDatabase();
const db = database.db;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
let alice: string;
let bob: string;

async function makeUser(username: string) {
  const [row] = await db
    .insert(users)
    .values({ username, email: `${username}@example.invalid`, passwordHash: "!disabled" })
    .returning({ id: users.id });
  return row.id;
}

const recipe = (overrides: Record<string, unknown> = {}) => ({
  title: "Lemon drizzle cake",
  description: "Zesty and moist",
  ingredients: [{ name: "flour", quantity: "200", unit: "g" }, { name: "lemons" }],
  steps: ["Mix", "Bake for 40 minutes"],
  ...overrides,
});

beforeAll(async () => {
  await database.migrate();
  alice = await makeUser("alice");
  bob = await makeUser("bob");
}, 30000);

afterAll(() => database.close());

describe("creating and reading recipes", () => {
  it("saves ingredients and steps in order and returns them to the author", async () => {
    const { id } = await createRecipe(db, alice, recipe({ servings: 8 }));
    const found = await getRecipe(db, id, alice);
    expect(found).toMatchObject({
      title: "Lemon drizzle cake",
      servings: 8,
      authorUsername: "alice",
      isAuthor: true,
      steps: ["Mix", "Bake for 40 minutes"],
    });
    expect(found?.ingredients.map((i) => i.name)).toEqual(["flour", "lemons"]);
  });

  it("rejects invalid input with a VALIDATION_ERROR", async () => {
    await expect(createRecipe(db, alice, recipe({ steps: [] }))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });
  });

  it("hides private recipes from everyone except the author", async () => {
    const { id } = await createRecipe(db, alice, recipe({ title: "Secret sauce", visibility: "private" }));
    expect(await getRecipe(db, id, alice)).not.toBeNull();
    expect(await getRecipe(db, id, bob)).toBeNull();
    expect(await getRecipe(db, id, null)).toBeNull();
  });

  it("returns null for unknown or malformed ids", async () => {
    expect(await getRecipe(db, "00000000-0000-0000-0000-000000000000", null)).toBeNull();
    expect(await getRecipe(db, "not-a-uuid", null)).toBeNull();
  });
});

describe("listing public recipes", () => {
  it("lists only public recipes, newest first, and searches title and description", async () => {
    await createRecipe(db, bob, recipe({ title: "Banana bread", description: "Uses ripe bananas" }));
    const all = await listPublicRecipes(db);
    expect(all.items.map((r) => r.title)).not.toContain("Secret sauce");
    expect(all.items[0].title).toBe("Banana bread");

    const search = await listPublicRecipes(db, { q: "banana" });
    expect(search.items.map((r) => r.title)).toEqual(["Banana bread"]);
    expect(search.total).toBe(1);
  });

  it("treats % and _ in searches as normal characters", async () => {
    expect((await listPublicRecipes(db, { q: "%" })).total).toBe(0);
  });

  it("pages results", async () => {
    for (let i = 0; i < PAGE_SIZE; i++) await createRecipe(db, bob, recipe({ title: `Soup number ${i}` }));
    const page1 = await listPublicRecipes(db, { page: 1 });
    const page2 = await listPublicRecipes(db, { page: 2 });
    expect(page1.items).toHaveLength(PAGE_SIZE);
    expect(page2.items.length).toBeGreaterThan(0);
    expect(page2.items[0].id).not.toBe(page1.items[0].id);
  });
});

describe("an author's own recipes", () => {
  it("lists the author's public and private recipes, and nobody else's", async () => {
    const carol = await makeUser("carol");
    await createRecipe(db, carol, recipe({ title: "Carol public stew" }));
    await createRecipe(db, carol, recipe({ title: "Carol secret curry", visibility: "private" }));

    const mine = await listRecipesByAuthor(db, carol);
    expect(mine.map((r) => [r.title, r.visibility])).toEqual([
      ["Carol secret curry", "private"],
      ["Carol public stew", "public"],
    ]);
    expect((await listRecipesByAuthor(db, bob)).map((r) => r.title)).not.toContain("Carol secret curry");
  });
});

describe("recipe images", () => {
  it("serves a public recipe's image to anyone but a private recipe's image only to its owner", async () => {
    const pub = await saveImage(db, alice, PNG);
    const priv = await saveImage(db, alice, PNG);
    await createRecipe(db, alice, recipe({ imageId: pub.id }));
    await createRecipe(db, alice, recipe({ imageId: priv.id, visibility: "private" }));

    expect(await getImageForViewer(db, pub.id, null)).toMatchObject({ mimeType: "image/png", isPublic: true });
    expect(await getImageForViewer(db, priv.id, null)).toBeNull();
    expect(await getImageForViewer(db, priv.id, bob)).toBeNull();
    expect(await getImageForViewer(db, priv.id, alice)).toMatchObject({ isPublic: false });
  });

  it("stops users attaching someone else's image", async () => {
    const image = await saveImage(db, alice, PNG);
    await expect(createRecipe(db, bob, recipe({ imageId: image.id }))).rejects.toBeInstanceOf(AppError);
  });

  it("rejects files that are not images, and images over 1 MB", async () => {
    await expect(saveImage(db, alice, new TextEncoder().encode("hello"))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    const big = new Uint8Array(1024 * 1024 + 1);
    big.set([0xff, 0xd8, 0xff]);
    await expect(saveImage(db, alice, big)).rejects.toMatchObject({ code: "PAYLOAD_TOO_LARGE", status: 413 });
  });
});

describe("editing and deleting recipes", () => {
  it("lets the author replace the details, ingredients and steps, keeping the photo", async () => {
    const image = await saveImage(db, alice, PNG);
    const { id } = await createRecipe(db, alice, recipe({ imageId: image.id }));
    await updateRecipe(db, alice, id, recipe({ title: "Orange drizzle cake", ingredients: [{ name: "oranges" }], steps: ["Zest"] }));

    expect(await getRecipe(db, id, alice)).toMatchObject({
      title: "Orange drizzle cake",
      imageId: image.id,
      ingredients: [{ name: "oranges", quantity: null, unit: null }],
      steps: ["Zest"],
    });
  });

  it("treats another user's recipe as not found, so it cannot be edited or deleted", async () => {
    const { id } = await createRecipe(db, alice, recipe());
    await expect(updateRecipe(db, bob, id, recipe({ title: "Hacked" }))).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteRecipe(db, bob, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await getRecipe(db, id, alice))?.title).toBe("Lemon drizzle cake");
  });

  it("validates edits the same way as new recipes", async () => {
    const { id } = await createRecipe(db, alice, recipe());
    await expect(updateRecipe(db, alice, id, recipe({ steps: [] }))).rejects.toBeInstanceOf(AppError);
  });

  it("deletes the recipe together with its likes and favourites", async () => {
    const { id } = await createRecipe(db, alice, recipe());
    await setLike(db, bob, id, true);
    await setFavourite(db, bob, id, true);
    await deleteRecipe(db, alice, id);
    expect(await getRecipe(db, id, alice)).toBeNull();
    expect((await listFavourites(db, bob)).map((r) => r.id)).not.toContain(id);
  });
});

describe("likes and favourites", () => {
  it("counts each user's like once and can be undone", async () => {
    const { id } = await createRecipe(db, alice, recipe());
    await setLike(db, bob, id, true);
    expect(await setLike(db, bob, id, true)).toEqual({ liked: true, likeCount: 1 });
    expect(await setLike(db, alice, id, true)).toEqual({ liked: true, likeCount: 2 });
    expect(await setLike(db, bob, id, false)).toEqual({ liked: false, likeCount: 1 });

    expect(await getRecipe(db, id, alice)).toMatchObject({ likeCount: 1, likedByViewer: true });
    expect(await getRecipe(db, id, bob)).toMatchObject({ likeCount: 1, likedByViewer: false });
  });

  it("lists a user's favourites, and drops ones that become private", async () => {
    const { id } = await createRecipe(db, alice, recipe({ title: "Favourite pie" }));
    await setFavourite(db, bob, id, true);
    expect(await getRecipe(db, id, bob)).toMatchObject({ favouritedByViewer: true });
    expect((await listFavourites(db, bob)).map((r) => r.title)).toContain("Favourite pie");

    await updateRecipe(db, alice, id, recipe({ title: "Favourite pie", visibility: "private" }));
    expect((await listFavourites(db, bob)).map((r) => r.id)).not.toContain(id);
  });

  it("does not let users like or favourite a private recipe they cannot see", async () => {
    const { id } = await createRecipe(db, alice, recipe({ visibility: "private" }));
    await expect(setLike(db, bob, id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(setFavourite(db, bob, id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
