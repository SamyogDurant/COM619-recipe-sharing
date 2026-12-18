// SPDX-License-Identifier: Apache-2.0
import { randomUUID } from "node:crypto";
import { test, expect, type APIRequestContext } from "@playwright/test";
async function register(request: APIRequestContext) {
  const username = "chef_" + randomUUID().slice(0, 8);
  const response = await request.post("/api/auth/register", {
    data: {
      username,
      email: username + "@example.invalid",
      password: randomUUID(),
    },
  });
  expect(response.status()).toBe(201);
}
test("only the comment author can edit or delete a comment", async ({
  page,
  request,
}) => {
  await register(page.request);
  const recipe = await page.request.post("/api/recipes", {
    data: {
      title: "Pasta",
      ingredients: [{ name: "pasta" }],
      steps: ["Boil."],
    },
  });
  expect(recipe.status()).toBe(201);
  const { id } = await recipe.json();
  const url = "/api/recipes/" + id + "/comments";
  expect((await request.post(url, { data: { body: "Guest" } })).status()).toBe(
    401,
  );
  await page.goto("/recipes/" + id);
  await page.getByLabel("Add a comment").fill("Lovely pasta");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByText("Lovely pasta", { exact: true })).toBeVisible();
  const [row] = await (await request.get(url)).json();
  expect(row.isOwner).toBe(false);
  const item = "/api/comments/" + row.id;
  expect((await request.delete(item)).status()).toBe(401);
  await register(request);
  expect(
    (await request.patch(item, { data: { body: "Changed" } })).status(),
  ).toBe(403);
  expect((await request.delete(item)).status()).toBe(403);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Edit comment").fill("Added garlic");
  await page.getByRole("button", { name: "Save edit" }).click();
  await expect(page.getByText("Added garlic", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
await page
  .getByRole("list", { name: "Recipe comments" })
  .getByRole("button", { name: "Delete", exact: true })
  .click();
  await expect(
    page.getByRole("heading", { name: "Comments (0)" }),
  ).toBeVisible();
  expect(await (await request.get(url)).json()).toEqual([]);
});
