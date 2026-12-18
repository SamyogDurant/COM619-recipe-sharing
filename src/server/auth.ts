// SPDX-License-Identifier: Apache-2.0
import { z } from "zod";
import { loginAccount, registerAccount, type SessionUser } from "@/lib/auth";

const login = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email("Enter a valid email address.")),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(72)
    .refine(
      (value) => new TextEncoder().encode(value).length <= 72,
      "Passwords must be at most 72 bytes. Try fewer characters.",
    ),
});
const register = login.extend({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9_]{3,30}$/,
      "Use 3–30 letters, numbers or underscores for your username.",
    ),
  password: login.shape.password.refine(
    (value) => value.length >= 12 && !!value.trim(),
    "Choose a password of at least 12 characters.",
  ),
});

type Result =
  | { user: SessionUser }
  | {
      status: number;
      error: {
        code: string;
        message: string;
        details?: Record<string, string[] | undefined>;
      };
    };

export async function authenticate(
  mode: "register" | "login",
  data: unknown,
): Promise<Result> {
  const parsed =
    mode === "register" ? register.safeParse(data) : login.safeParse(data);
  if (!parsed.success)
    return {
      status: 400,
      error: {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0].message,
        details: z.flattenError(parsed.error).fieldErrors,
      },
    };
  const input = parsed.data;
  if ("username" in input && typeof input.username === "string") {
    const user = await registerAccount({ ...input, username: input.username });
    return user
      ? { user }
      : {
          status: 409,
          error: {
            code: "CONFLICT",
            message: "That email or username is already in use.",
          },
        };
  }
  const user = await loginAccount(input);
  return user
    ? { user }
    : {
        status: 401,
        error: {
          code: "UNAUTHENTICATED",
          message: "Incorrect email or password.",
        },
      };
}
