// SPDX-License-Identifier: Apache-2.0
import {
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { createPgliteDatabase } from "@/db/client";
import { users } from "@/db/schema";
import { getDb } from "@/db";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { requireUser } from "@/lib/auth";

vi.mock("@/db", () => ({ getDb: vi.fn() }));
const jar = vi.hoisted(
  () =>
    new Map<
      string,
      { value: string; httpOnly: boolean; maxAge: number; sameSite: string }
    >(),
);
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (
      name: string,
      value: string,
      opts: { httpOnly: boolean; maxAge: number; sameSite: string },
    ) => jar.set(name, { value, ...opts }),
    delete: (name: string) => jar.delete(name),
  }),
}));
const db = createPgliteDatabase();
beforeAll(async () => {
  await db.migrate();
  vi.mocked(getDb).mockReturnValue(db.db);
}, 30000);
beforeEach(() => {
  jar.clear();
  vi.stubEnv("SESSION_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("VERCEL", undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
});
afterAll(() => db.close());
function request(data: unknown, origin = "http://localhost") {
  return new Request("http://localhost/api/auth", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
const credentials = {
  email: "Alice@example.org",
  username: "Alice_9",
  password: "correct local test phrase",
};
describe("account routes", () => {
  it("registers, verifies a session, clears it and accepts login again", async () => {
    const response = await register(request(credentials));
    expect(response.status).toBe(201);
    const user = await response.json();
    expect(user).toEqual({
      id: expect.any(String),
      username: "alice_9",
      displayName: null,
    });
    const [row] = await db.db.select().from(users).where(eq(users.id, user.id));
    expect(row.email).toBe("alice@example.org");
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(jar.get("session")).toMatchObject({
      httpOnly: true,
      maxAge: 604800,
      sameSite: "lax",
    });
    expect(await requireUser()).toEqual(user);
    expect(await (await me()).json()).toEqual(user);
    expect((await logout(request({}))).status).toBe(204);
    expect((await me()).status).toBe(401);
    expect(
      (await login(request({ ...credentials, password: "incorrect" }))).status,
    ).toBe(401);
    expect(jar.size).toBe(0);
    expect((await login(request(credentials))).status).toBe(200);
    expect(await requireUser()).toEqual(user);
    jar.get("session")!.value += "x";
    expect((await me()).status).toBe(401);
  }, 20000);

  it("rejects duplicate email addresses and usernames after normalisation", async () => {
    const input = {
      ...credentials,
      username: "chef",
      email: "chef@example.org",
    };
    expect((await register(request(input))).status).toBe(201);
    await logout(request({}));
    expect(
      (
        await register(
          request({ ...input, username: "another", email: "CHEF@example.org" }),
        )
      ).status,
    ).toBe(409);
    expect(
      (
        await register(
          request({ ...input, username: "CHEF", email: "other@example.org" }),
        )
      ).status,
    ).toBe(409);
    expect(jar.size).toBe(0);
  }, 20000);

  it.each([
    { username: "A!" },
    { password: "123" },
    { password: "é".repeat(37) },
    { email: "invalid" },
  ])("rejects invalid account fields", async (bad) => {
    const response = await register(request({ ...credentials, ...bad }));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });
  it("refuses cross-origin login", async () => {
    expect(
      (await login(request(credentials, "https://example.org"))).status,
    ).toBe(403);
  });
  it("ignores the old demo flag and treats a guest as signed out", async () => {
    vi.stubEnv("FORKFUL_DEMO_AUTH", "1");
    expect((await me()).status).toBe(401);
  });
});
