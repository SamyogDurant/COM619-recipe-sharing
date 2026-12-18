// SPDX-License-Identifier: Apache-2.0
"use server";
import { redirect } from "next/navigation";
import { authenticate } from "@/server/auth";
import { endSession } from "@/lib/auth";

export async function submitAccount(
  mode: "login" | "register",
  _last: string,
  data: FormData,
) {
  try {
    const result = await authenticate(mode, Object.fromEntries(data));
    if ("error" in result) return result.error.message;
  } catch {
    console.error(
      "Account form failed. Check the database, migrations and session configuration.",
    );
    return "Account service unavailable. Please try again.";
  }
  redirect("/");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}
