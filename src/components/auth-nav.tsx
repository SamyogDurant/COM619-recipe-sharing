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
        className="rounded-full bg-emerald-900 px-4 py-2 text-white"
      >
        Sign up
      </Link>
    </>
  );
}
export default function AuthNav() {
  return (
    <nav
      aria-label="Account"
      className="flex min-h-16 items-center gap-4 border-b border-neutral-200 px-4 py-3 text-sm font-medium sm:px-10"
    >
      <Link
        href="/"
        className="mr-auto font-serif text-2xl font-bold tracking-tight"
      >
        Forkful
      </Link>
      <Suspense fallback={<span aria-label="Loading account">…</span>}>
        <AccountLinks />
      </Suspense>
    </nav>
  );
}
