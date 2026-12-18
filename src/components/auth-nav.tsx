// SPDX-License-Identifier: Apache-2.0
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";

async function AccountLinks() {
  const user = await getCurrentUser();
  return user ? (
    <>
      <span className="max-w-36 truncate">@{user.username}</span>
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
