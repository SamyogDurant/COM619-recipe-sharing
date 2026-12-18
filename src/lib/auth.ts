// SPDX-License-Identifier: Apache-2.0
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string | null;
};

const fields = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
};
const ttl = 7 * 24 * 60 * 60;
const issuer = "forkful";
const audience = "forkful-web";

function key() {
  const value = process.env.SESSION_SECRET?.trim();
  if (!value || value.length < 32)
    throw new Error("SESSION_SECRET must be configured");
  return new TextEncoder().encode(value);
}

function checkConfig() {
  key();
  if (process.env.VERCEL && !process.env.DATABASE_URL?.trim()) {
    throw new Error("Missing database configuration");
  }
}

async function startSession(id: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
  (await cookies()).set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ttl,
    path: "/",
  });
}

export async function endSession() {
  (await cookies()).delete("session");
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;
  checkConfig();
  const secret = key();
  let id: string;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer,
      audience,
      requiredClaims: ["exp", "sub", "iat"],
    });
    id = z.uuid().parse(payload.sub);
  } catch {
    return null;
  }
  const [user] = await getDb()
    .select(fields)
    .from(users)
    .where(eq(users.id, id));
  return user ?? null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function registerAccount(input: {
  email: string;
  username: string;
  password: string;
}) {
  checkConfig();
  const passwordHash = await bcrypt.hash(input.password, 12);
  const [user] = await getDb()
    .insert(users)
    .values({
      email: input.email,
      username: input.username,
      passwordHash,
    })
    .onConflictDoNothing()
    .returning(fields);
  if (!user) return null;
  await startSession(user.id);
  return user;
}

// Use the same bcrypt workload for unknown accounts and disabled legacy demo users.
const dummyHash =
  "$2b$12$KIXx8gHnRJrEnNwu1Zt.mOkN5s6e0JVBkGmBaiXhe.AltU5uiTHXu";
export async function loginAccount(input: { email: string; password: string }) {
  checkConfig();
  const [record] = await getDb()
    .select({ ...fields, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, input.email));
  const enabled = record?.passwordHash.startsWith("$2");
  const valid = await bcrypt.compare(
    input.password,
    enabled ? record.passwordHash : dummyHash,
  );
  if (!record || !enabled || !valid) return null;
  await startSession(record.id);
  return {
    id: record.id,
    username: record.username,
    displayName: record.displayName,
  };
}
