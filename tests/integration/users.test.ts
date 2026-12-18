// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPgliteDatabase } from "@/db/client";
import { users } from "@/db/schema";

const database = createPgliteDatabase();

beforeAll(async () => {
  await database.migrate();
}, 30000);

afterAll(() => database.close());

describe("users migration", () => {
  it("creates a user with defaults and preserves it on a second migration", async () => {
    const [row] = await database.db
      .insert(users)
      .values({
        username: "cook_1",
        email: "cook1@example.invalid",
        passwordHash: "!disabled",
      })
      .returning({ id: users.id, theme: users.theme, units: users.units });
    expect(row).toMatchObject({ theme: "system", units: "metric" });
    await database.migrate();
    const rows = await database.db.select({ id: users.id }).from(users);
    expect(rows).toContainEqual({ id: row.id });
  });

  it("rejects duplicate usernames", async () => {
    const data = {
      username: "baker",
      email: "baker@example.invalid",
      passwordHash: "!disabled",
    };
    await database.db.insert(users).values(data);
    await expect(
      database.db
        .insert(users)
        .values({ ...data, email: "other@example.invalid" })
        .execute(),
    ).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("rejects mixed-case usernames at the database boundary", async () => {
    await expect(
      database.db
        .insert(users)
        .values({
          username: "Dashiel",
          email: "test@example.invalid",
          passwordHash: "!disabled",
        })
        .execute(),
    ).rejects.toMatchObject({ cause: { code: "23514" } });
  });
});
