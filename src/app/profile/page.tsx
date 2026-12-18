// SPDX-License-Identifier: Apache-2.0
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/db";
import { getSettings } from "@/server/profile";
import ProfileForm from "./profile-form";

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-xl">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <Suspense fallback={<p>Loading profile…</p>}>
        <Settings />
      </Suspense>
    </main>
  );
}
async function Settings() {
  const user = await requireUser();
  return <ProfileForm initial={await getSettings(getDb(), user.id)} />;
}
