// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { RecipeCard } from "@/components/recipe-card";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { listFavourites, listPublicRecipes, listRecipesByAuthor } from "@/server/recipes";

export default function Home(props: PageProps<"/">) {
  return (
    <main>
      <section className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Forkful</h1>
        <p className="mt-2 text-lg text-stone-600 dark:text-stone-400">Share recipes, find new favourites.</p>
        <form action="/" role="search" className="mx-auto mt-6 flex max-w-md gap-2">
          <label htmlFor="q" className="sr-only">
            Search recipes
          </label>
          <input
            id="q"
            name="q"
            type="search"
            placeholder="Search recipes…"
            className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900"
          />
          <button className="rounded-lg bg-stone-900 px-4 py-2 text-white dark:bg-stone-100 dark:text-stone-900">
            Search
          </button>
        </form>
      </section>
      <Suspense fallback={null}>
        <YourRecipes />
      </Suspense>
      <Suspense fallback={<p className="text-center text-stone-500">Loading recipes…</p>}>
        <RecipeGrid searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

// Shown only to signed-in users: their own recipes, including private ones, which never
// appear in the public list or search.
async function YourRecipes() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [mine, saved] = await Promise.all([listRecipesByAuthor(getDb(), user.id), listFavourites(getDb(), user.id)]);
  return (
    <section aria-labelledby="your-recipes" className="mb-10">
      <h2 id="your-recipes" className="mb-4 text-2xl font-semibold tracking-tight">
        Your recipes
      </h2>
      {mine.length === 0 ? (
        <p className="text-stone-500">
          You have not shared any recipes yet.{" "}
          <Link href="/recipes/new" className="text-amber-700 underline">
            Share your first one
          </Link>
          .
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Your recipes">
          {mine.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </ul>
      )}
      {saved.length > 0 && (
        <>
          <h2 className="mb-4 mt-10 text-2xl font-semibold tracking-tight">Your favourites</h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Your favourites">
            {saved.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </ul>
        </>
      )}
      <h2 className="mt-10 text-2xl font-semibold tracking-tight">All recipes</h2>
    </section>
  );
}

async function RecipeGrid({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  await connection(); // recipes change all the time, so always read them at request time
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const page = Number(typeof params.page === "string" ? params.page : 1) || 1;
  const { items, total, pageSize } = await listPublicRecipes(getDb(), { q, page });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const link = (p: number) => `/?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  if (items.length === 0) {
    return (
      <p className="text-center text-stone-500">
        {q ? `No recipes match “${q}”.` : "No recipes yet."}{" "}
        <Link href="/recipes/new" className="text-amber-700 underline">
          Share the first one
        </Link>
        .
      </p>
    );
  }

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Recipes">
        {items.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </ul>
      {pages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-4 text-sm" aria-label="Pagination">
          {page > 1 && <Link href={link(page - 1)}>← Newer</Link>}
          <span className="text-stone-500">
            Page {page} of {pages}
          </span>
          {page < pages && <Link href={link(page + 1)}>Older →</Link>}
        </nav>
      )}
    </>
  );
}
