// SPDX-License-Identifier: Apache-2.0
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { AppError } from "@/server/errors";
import { publicProfile } from "@/server/profile";

type Props = PageProps<"/users/[username]">;
export default function PublicPage({ params }: Props) {
  return (
    <Suspense fallback={<p>Loading profile…</p>}>
      <Profile params={params} />
    </Suspense>
  );
}
async function Profile({ params }: Pick<Props, "params">) {
  await connection();
  const { username } = await params;
  const user = await publicProfile(getDb(), username).catch((error) => {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  });
  return (
    <main className="mx-auto max-w-2xl space-y-4 break-words">
      {user.avatarImageId && (
        <Image
          unoptimized
          src={"/api/images/" + user.avatarImageId}
          alt={"Avatar of @" + user.username}
          width={96}
          height={96}
          className="size-24 rounded-full object-cover"
        />
      )}
      <h1 className="text-3xl font-bold">
        {user.displayName || "@" + user.username}
      </h1>
      {user.displayName && <p>@{user.username}</p>}
      <p className="whitespace-pre-wrap">{user.bio}</p>
      <h2 className="text-xl font-semibold">Public recipes</h2>
      {user.recipes.length ? (
        <ul className="space-y-3">
          {user.recipes.map((r) => (
            <li key={r.id}>
              <Link className="underline" href={"/recipes/" + r.id}>
                {r.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No public recipes yet.</p>
      )}
    </main>
  );
}
