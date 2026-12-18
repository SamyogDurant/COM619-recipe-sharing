// SPDX-License-Identifier: Apache-2.0
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import type { listComments } from "@/server/comments";

type Props = {
  initial: Awaited<ReturnType<typeof listComments>>;
  recipeId: string;
  signedIn: boolean;
};
const input =
  "mt-2 block w-full rounded-lg border border-stone-300 bg-white p-3 dark:border-stone-600 dark:bg-stone-900";
const button =
  "mt-2 rounded-lg bg-amber-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60";
export default function Comments({ initial, recipeId, signedIn }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const router = useRouter();
  const busy = sending || refreshing;
  async function submit(
    method: "POST" | "PATCH" | "DELETE",
    id: string,
    event?: FormEvent<HTMLFormElement>,
  ) {
    event?.preventDefault();
    const form = event?.currentTarget;
    const body = form ? new FormData(form).get("body") : null;
    setError("");
    setSending(true);
    try {
      const url =
        method === "POST"
          ? "/api/recipes/" + recipeId + "/comments"
          : "/api/comments/" + id;
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: form ? JSON.stringify({ body }) : undefined,
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error.message);
        return;
      }
      form?.reset();
      setEditing(null);
      startTransition(() => router.refresh());
    } catch {
      setError("Could not update comments. Please try again.");
    } finally {
      setSending(false);
    }
  }
  return (
    <section
      className="mt-10 border-t border-stone-300 pt-6 dark:border-stone-700"
      aria-busy={busy}
    >
      <h2 className="text-xl font-semibold">Comments ({initial.length})</h2>
      {signedIn ? (
        <form onSubmit={(event) => submit("POST", "", event)} className="my-4">
          <label>
            Add a comment
            <textarea
              name="body"
              required
              maxLength={1000}
              rows={3}
              className={input}
              disabled={busy}
            />
          </label>
          <button className={button} disabled={busy}>
            Post comment
          </button>
        </form>
      ) : (
        <p className="my-4">
          <Link href="/login" className="underline">
            Log in
          </Link>{" "}
          to leave a comment.
        </p>
      )}
      {error && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <ul
        aria-label="Recipe comments"
        className="divide-y divide-stone-200 dark:divide-stone-700"
      >
        {initial.map((c) => (
          <li key={c.id} className="py-4">
            <Link className="font-semibold" href={"/users/" + c.username}>
              @{c.username}
            </Link>
            {editing === c.id ? (
              <form onSubmit={(event) => submit("PATCH", c.id, event)}>
                <label className="mt-2 block">
                  Edit comment
                  <textarea
                    name="body"
                    className={input}
                    defaultValue={c.body}
                    maxLength={1000}
                    required
                    disabled={busy}
                  />
                </label>
                <button disabled={busy} className={button}>
                  Save edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="ml-4 underline"
                  onClick={() => {
                    setEditing(null);
                    setError("");
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <>
                <p className="my-2 whitespace-pre-wrap wrap-anywhere">
                  {c.body}
                </p>
                {c.isOwner && (
                  <div className="flex gap-4 text-sm">
                    <button
                      disabled={busy}
                      className="underline"
                      onClick={() => setEditing(c.id)}
                    >
                      Edit
                    </button>
                    <button
                      disabled={busy}
                      className="text-red-700 underline dark:text-red-300"
                      onClick={() => {
                        if (window.confirm("Delete this comment?"))
                          void submit("DELETE", c.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
