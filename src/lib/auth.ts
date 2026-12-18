// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string | null;
};

// Temporary issue #3 identity. Replace this implementation with sessions in #4.
// The marker is deliberately not a usable password hash.
const demo = {
  email: "forkful-demo@example.invalid",
  username: "forkful_demo",
  displayName: "Demo cook",
  passwordHash: "!disabled-local-demo",
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.FORKFUL_DEMO_AUTH !== "1" ||
    process.env.VERCEL ||
    process.env.DATABASE_URL?.trim()
  )
    return null;

  // Keep the database-generated UUID stable across requests so recipe FKs work.
  const db = getDb();
  await db.insert(users).values(demo).onConflictDoNothing();
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
    })
    .from(users)
    .where(
      and(
        eq(users.email, demo.email),
        eq(users.username, demo.username),
        eq(users.passwordHash, demo.passwordHash),
      ),
    );
  return user ?? null;
}

// Page guard. The API in #4 must translate missing sessions to JSON 401.
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
