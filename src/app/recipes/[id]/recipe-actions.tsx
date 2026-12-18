// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteRecipeAction, setFavouriteAction, setLikeAction } from "./actions";

const button =
  "rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:hover:bg-stone-800";

type Props = {
  recipeId: string;
  signedIn: boolean;
  isAuthor: boolean;
  likeCount: number;
  liked: boolean;
  favourited: boolean;
};

export function RecipeActions({ recipeId, signedIn, isAuthor, likeCount, liked, favourited }: Props) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Recipe actions">
      {signedIn ? (
        <>
          <button
            type="button"
            className={button}
            aria-pressed={liked}
            disabled={pending}
            onClick={() => startTransition(() => setLikeAction(recipeId, !liked))}
          >
            {liked ? "♥ Liked" : "♡ Like"} · {likeCount}
          </button>
          <button
            type="button"
            className={button}
            aria-pressed={favourited}
            disabled={pending}
            onClick={() => startTransition(() => setFavouriteAction(recipeId, !favourited))}
          >
            {favourited ? "★ Favourited" : "☆ Favourite"}
          </button>
        </>
      ) : (
        <p className="text-sm text-stone-500">
          ♥ {likeCount} · <Link href="/login" className="underline">Log in</Link> to like or save this recipe
        </p>
      )}
      {isAuthor && (
        <>
          <Link href={`/recipes/${recipeId}/edit`} className={button}>
            Edit
          </Link>
          <button
            type="button"
            className={`${button} text-red-700 dark:text-red-400`}
            disabled={pending}
            onClick={() => {
              if (window.confirm("Delete this recipe? This cannot be undone.")) {
                startTransition(() => deleteRecipeAction(recipeId));
              }
            }}
          >
            Delete
          </button>
        </>
      )}
    </div>
  );
}
