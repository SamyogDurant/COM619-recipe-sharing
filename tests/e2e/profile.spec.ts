// SPDX-License-Identifier: Apache-2.0
import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";

test("a cook saves a photo, preferences and a public profile", async ({
  page,
}) => {
  const username = "chef_" + randomUUID().slice(0, 8);
  expect(
    (await page.request.patch("/api/me", { data: { theme: "dark" } })).status(),
  ).toBe(401);
  expect(
    (
      await page.request.post("/api/auth/register", {
        data: {
          username,
          email: username + "@example.invalid",
          password: randomUUID(),
        },
      })
    ).status(),
  ).toBe(201);
  const created = await page.request.post("/api/recipes", {
    data: {
      title: "Banana bread",
      ingredients: [{ quantity: "200", unit: "g", name: "flour" }],
      steps: ["Mix."],
    },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/profile");
  await page.getByLabel("Display name").fill("Food lover");
  await page.getByLabel("Bio", { exact: true }).fill("Baking at home");
  await page.getByLabel("Theme").selectOption("dark");
  await page.getByLabel("Measurement units").selectOption("imperial");
  await page.getByLabel(/Profile picture/).setInputFiles({
    name: "cook.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC",
      "base64",
    ),
  });
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(page.getByLabel("Measurement units")).toHaveValue("imperial");
  await page.getByRole("link", { name: "View @" + username }).click();
  await expect(page.getByRole("heading", { name: "Food lover" })).toBeVisible();
  await expect(
    page.getByRole("main").getByText("Baking at home"),
  ).toBeVisible();
  const avatar = page.getByRole("img", { name: "Avatar of @" + username });
  await expect
    .poll(() => avatar.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  await page.goto("/recipes/" + id);
  await expect(page.getByText("7.05 oz flour")).toBeVisible();
});
