// SPDX-License-Identifier: Apache-2.0
"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { getSettings } from "@/server/profile";

type Settings = Awaited<ReturnType<typeof getSettings>>;
const field =
  "mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-600 dark:bg-stone-900";
async function send(url: string, request: RequestInit) {
  const response = await fetch(url, request);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error.message);
  return result;
}

export default function ProfileForm({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [picture, setPicture] = useState(initial.avatarImageId);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const file = data.get("file");
      let avatarImageId = data.has("remove") ? null : picture;
      if (file instanceof File && file.size) {
        if (file.size > 1024 * 1024)
          throw new Error("Images must be 1 MB or smaller.");
        const upload = new FormData();
        upload.set("file", file);
        avatarImageId = (
          await send("/api/images", { method: "POST", body: upload })
        ).id;
      }
      const result: Settings = await send("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: data.get("displayName"),
          bio: data.get("bio"),
          theme: data.get("theme"),
          units: data.get("units"),
          avatarImageId,
        }),
      });
      setPicture(result.avatarImageId);
      form.querySelector<HTMLInputElement>('input[type="file"]')!.value = "";
      const remove = form.querySelector<HTMLInputElement>(
        'input[name="remove"]',
      );
      if (remove) remove.checked = false;
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your profile.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={save}
      onChange={() => {
        setSaved(false);
        setError("");
      }}
      className="mt-5 space-y-6"
    >
      <fieldset
        disabled={busy}
        className="space-y-4 rounded-2xl border border-stone-300 p-5 dark:border-stone-700"
      >
        <legend className="px-2 text-lg font-semibold">Public details</legend>
        <div className="flex items-center gap-4">
          {picture ? (
            <Image
              src={"/api/images/" + picture}
              alt="Current profile picture"
              width={72}
              height={72}
              unoptimized
              className="size-18 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-16 place-items-center rounded-full bg-amber-100 text-2xl font-semibold text-amber-900">
              {initial.username[0].toUpperCase()}
            </span>
          )}
          <Link className="underline" href={"/users/" + initial.username}>
            View @{initial.username}
          </Link>
        </div>
        <label className="block">
          Profile picture
          <input
            name="file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="my-2 block max-w-full text-sm file:mr-3 file:rounded file:bg-stone-200 file:p-2 file:text-stone-900"
          />
          <small>
            JPEG, PNG or WebP up to 1 MB. This picture will be public.
          </small>
        </label>
        {picture && (
          <label className="block">
            <input name="remove" type="checkbox" /> Remove current picture
          </label>
        )}
        <label className="block">
          Display name
          <input
            name="displayName"
            className={field}
            maxLength={60}
            defaultValue={initial.displayName ?? ""}
          />
        </label>
        <label className="block">
          Bio
          <textarea
            name="bio"
            className={field}
            rows={3}
            maxLength={500}
            defaultValue={initial.bio ?? ""}
          />
        </label>
      </fieldset>
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Preferences</legend>
        <label>
          Theme
          <select className={field} name="theme" defaultValue={initial.theme}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label>
          Measurement units
          <select className={field} name="units" defaultValue={initial.units}>
            <option value="metric">Metric</option>
            <option value="imperial">Imperial (UK)</option>
          </select>
        </label>
      </fieldset>
      <div className="flex items-center gap-4">
        <button
          disabled={busy}
          className="rounded-lg bg-amber-800 px-4 py-2 font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save changes"}
        </button>
        {saved && <p role="status">Profile saved.</p>}
        {error && (
          <p role="alert" className="text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
