// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createPgliteDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { getDb } from "@/db";

vi.mock("@/db", () => ({ getDb: vi.fn() }));
const database = createPgliteDatabase();

beforeAll(async () => {
  await database.migrate();
  vi.mocked(getDb).mockReturnValue(database.db);
}, 30000);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
afterAll(() => database.close());

function enableDemo() {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("FORKFUL_DEMO_AUTH", "1");
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("DATABASE_URL", undefined);
}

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

describe("temporary local auth", () => {
  it("returns the same persisted identity without password or email", async () => {
    enableDemo();
    const user = await requireUser();
    expect(user).toEqual({
      id: expect.any(String),
      username: "forkful_demo",
      displayName: "Demo cook",
    });
    expect(await getCurrentUser()).toEqual(user);
  });

  it.each([
    ["NODE_ENV", "production"],
    ["FORKFUL_DEMO_AUTH", "0"],
    ["VERCEL", "1"],
    ["DATABASE_URL", "postgres://example.invalid/test"],
  ])("disables demo access with %s=%s", async (key, value) => {
    enableDemo();
    vi.stubEnv(key, value);
    expect(await getCurrentUser()).toBeNull();
    expect(getDb).not.toHaveBeenCalled();
  });
});
