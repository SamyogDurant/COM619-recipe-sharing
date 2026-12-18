// SPDX-License-Identifier: Apache-2.0
import { getSettings } from "@/server/profile";
import { getDb } from "@/db";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";

async function AccountLinks() {
  const user = await getCurrentUser();
  const theme = user ? (await getSettings(getDb(), user.id)).theme : "system";
  return user ? (
    <>
      <Link
        href="/profile"
        data-theme={theme}
        className="max-w-36 truncate underline"
      >
        @{user.username}
      </Link>
      <Link href="/logout">Log out</Link>
    </>
  ) : (
    <>
      <Link href="/login">Log in</Link>
      <Link
        href="/register"
        className="rounded-full bg-amber-800 px-4 py-2 text-white"
      >
        Sign up
      </Link>
    </>
  );
}
export default function AuthNav() {
  return (
    <div className="flex items-center gap-3 text-sm font-medium">
      <Suspense fallback={<span aria-label="Loading account">…</span>}>
        <AccountLinks />
      </Suspense>
    </div>
  );
}
