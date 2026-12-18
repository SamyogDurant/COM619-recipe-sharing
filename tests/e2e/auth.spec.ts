// SPDX-License-Identifier: Apache-2.0
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("register, refresh, log out and log back in", async ({ page }) => {
  const base = process.env.FORKFUL_E2E_URL || "http://127.0.0.1:3000";
  if (!["127.0.0.1", "localhost"].includes(new URL(base).hostname)) {
    throw new Error("Run this account-creating test against a local database.");
  }
  const name = "cook_" + randomUUID().slice(0, 8);
  const email = name + "@example.invalid";
  const pass = randomUUID();
  const user = page.getByText("@" + name, { exact: true });
  const fill = async (password: string) => {
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.locator("input[name=password]:visible").fill(password);
  };
  await page.goto(base + "/register");
  await page.getByRole("textbox", { name: /Username/ }).fill(name);
  await fill(pass);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(user).toBeVisible({ timeout: 15000 });
  await page.reload();
  await expect(user).toBeVisible();
  expect((await page.request.get(base + "/api/auth/me")).status()).toBe(200);
  await page.getByRole("link", { name: "Log out" }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(base + "/login");
  expect((await page.request.get(base + "/api/auth/me")).status()).toBe(401);
  await fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await fill(pass);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(user).toBeVisible();
});
