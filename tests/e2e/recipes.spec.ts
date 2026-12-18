// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function registerCook(page: Page) {
  const username = "cook_" + randomUUID().slice(0, 8);
  const response = await page.request.post("/api/auth/register", {
    data: { username, email: username + "@example.invalid", password: randomUUID() },
  });
  expect(response.status()).toBe(201);
}

// One small PNG (8x8) used as the recipe photo.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC",
  "base64",
);

test.describe("recipe sharing", () => {
  test("a visitor sees the home page with search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Forkful" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search recipes" })).toBeVisible();
  });

  test("a user creates a recipe with a photo, then finds it by searching", async ({ page }) => {
    await registerCook(page);
    const title = `Test pancakes ${Date.now()}`;

    await page.goto("/");
    await page.getByRole("link", { name: "New recipe" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Description").fill("Made by the end-to-end test");
    await page.getByLabel("Servings").fill("4");
    await page.getByLabel("Ingredients").fill("200 g flour\n2 eggs\n300 ml milk");
    await page.getByLabel("Method").fill("Mix everything.\nCook in a hot pan.");
    await page.getByLabel("Photo").setInputFiles({ name: "pancakes.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("button", { name: "Publish recipe" }).click();

    // Lands on the new recipe's page
    await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: /^200 g flour$/ })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Cook in a hot pan." })).toBeVisible();
    const photo = page.getByRole("img", { name: title });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    // Appears in search results on the home page
    await page.goto(`/?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("list", { name: "Recipes", exact: true }).getByText(title)).toBeVisible();
  });

  test("a private recipe appears under Your recipes but is hidden from everyone else", async ({ page }) => {
    await registerCook(page);
    const title = `Secret momos ${Date.now()}`;

    await page.goto("/recipes/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Ingredients").fill("500 g chicken mince");
    await page.getByLabel("Method").fill("Fold and steam.");
    await page.getByLabel("Only me").check();
    await page.getByRole("button", { name: "Publish recipe" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const recipeUrl = page.url();

    // The author sees it, marked Private, in their own list but not in the public list
    await page.goto("/");
    const yours = page.getByRole("list", { name: "Your recipes", exact: true });
    await expect(yours.getByText(title)).toBeVisible();
    await expect(yours.getByText("Private").first()).toBeVisible();
    await expect(page.getByRole("list", { name: "Recipes", exact: true }).getByText(title)).toHaveCount(0);

    // A signed-out visitor gets a 404 for the recipe
    await page.context().clearCookies();
    await page.goto(recipeUrl);
    await expect(page.getByText("This page could not be found.")).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Your recipes" })).toHaveCount(0);
  });

  test("an author edits, likes, favourites and deletes their recipe", async ({ page }) => {
    await registerCook(page);
    const title = `Edit me ${Date.now()}`;

    await page.goto("/recipes/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Ingredients").fill("2 eggs");
    await page.getByLabel("Method").fill("Whisk.");
    await page.getByRole("button", { name: "Publish recipe" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();

    // Edit: the form is pre-filled, and the changes are saved
    await page.getByRole("link", { name: "Edit" }).click();
    await expect(page.getByLabel("Ingredients")).toHaveValue("2 eggs");
    await page.getByLabel("Title").fill(title + " (edited)");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: title + " (edited)" })).toBeVisible();
    const recipeUrl = page.url();

    // Like and favourite
    await page.getByRole("button", { name: /Like/ }).click();
    await expect(page.getByRole("button", { name: /Liked · 1/ })).toBeVisible();
    await page.getByRole("button", { name: /Favourite/ }).click();
    await expect(page.getByRole("button", { name: /Favourited/ })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("list", { name: "Your favourites", exact: true }).getByText(title + " (edited)")).toBeVisible();

    // Delete, after confirming
    await page.getByRole("list", { name: "Your favourites", exact: true }).getByText(title + " (edited)").click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto(recipeUrl);
    await expect(page.getByText("This page could not be found.")).toBeVisible();
  });

  test("the form explains what is wrong instead of saving bad input", async ({ page }) => {
    await registerCook(page);
    await page.goto("/recipes/new");
    await page.getByLabel("Title").fill("Toast");
    await page.getByLabel("Ingredients").fill("bread");
    await page.getByLabel("Method").fill("Toast it.");
    await page.getByLabel("Photo").setInputFiles({
      name: "not-an-image.png",
      mimeType: "image/png",
      buffer: Buffer.from("this is not an image"),
    });
    await page.getByRole("button", { name: "Publish recipe" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Only JPEG, PNG and WebP images are allowed." })).toBeVisible();
    await expect(page).toHaveURL(/\/recipes\/new$/);
  });

  test("the API returns JSON errors in the agreed format", async ({ request }) => {
    const missing = await request.get("/api/recipes/00000000-0000-0000-0000-000000000000");
    expect(missing.status()).toBe(404);
    expect(await missing.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Recipe not found.", details: null },
    });

    const health = await request.get("/api/health");
    expect(health.ok()).toBe(true);
    expect(await health.json()).toMatchObject({ status: "ok", db: "up" });
  });
});
