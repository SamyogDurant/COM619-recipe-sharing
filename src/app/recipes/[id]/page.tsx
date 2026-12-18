// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { listComments } from "@/server/comments";
import Comments from "./comments";
import Link from "next/link";
import { getSettings } from "@/server/profile";
import { measurement } from "@/lib/measurements";
import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getRecipe } from "@/server/recipes";
import { RecipeActions } from "./recipe-actions";

export default function RecipePage(props: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading recipe…</p>}>
      <RecipeView params={props.params} />
    </Suspense>
  );
}

function minutes(value: number | null) {
  return value === null ? null : value >= 60 ? `${Math.floor(value / 60)} h ${value % 60} min` : `${value} min`;
}

async function RecipeView({ params }: Pick<PageProps<"/recipes/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const viewer = await getCurrentUser();
  const recipe = await getRecipe(getDb(), id, viewer?.id ?? null);
  if (!recipe) notFound();

  const units = viewer ? (await getSettings(getDb(),viewer.id)).units : null;
  const facts = [
    recipe.servings && `Serves ${recipe.servings}`,
    recipe.prepMinutes !== null && `Prep ${minutes(recipe.prepMinutes)}`,
    recipe.cookMinutes !== null && `Cook ${minutes(recipe.cookMinutes)}`,
  ].filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl">
      {recipe.imageId && (
        <Image
          src={`/api/images/${recipe.imageId}`}
          alt={recipe.title}
          width={960}
          height={540}
          unoptimized
          className="mb-6 aspect-video w-full rounded-xl object-cover"
        />
      )}
      <h1 className="text-3xl font-bold tracking-tight">{recipe.title}</h1>
      <p className="mt-1 text-sm text-stone-500">
        by <Link className="underline" href={"/users/"+recipe.authorUsername}>{recipe.authorDisplayName ?? recipe.authorUsername}</Link>
        {recipe.visibility === "private" && (
          <span className="ml-2 rounded bg-stone-200 px-2 py-0.5 text-xs dark:bg-stone-800">Private</span>
        )}
      </p>
      <RecipeActions
        recipeId={recipe.id}
        signedIn={viewer !== null}
        isAuthor={recipe.isAuthor}
        likeCount={recipe.likeCount}
        liked={recipe.likedByViewer}
        favourited={recipe.favouritedByViewer}
      />
      {recipe.description && <p className="mt-4 text-lg text-stone-700 dark:text-stone-300">{recipe.description}</p>}
      {facts.length > 0 && <p className="mt-4 text-sm font-medium text-amber-800 dark:text-amber-300">{facts.join(" · ")}</p>}

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_2fr]">
        <section>
          <h2 className="mb-3 text-xl font-semibold">Ingredients</h2>
          <ul className="space-y-1">
            {recipe.ingredients.map((ing, i) => (
              <li key={i}>
                {measurement(ing.quantity, ing.unit, units)}
                {ing.quantity || ing.unit ? " " : ""}
                {ing.name}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-semibold">Method</h2>
          <ol className="list-decimal space-y-3 pl-5">
            {recipe.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      </div>
      <Comments recipeId={id} signedIn={!!viewer} initial={await listComments(getDb(), id, viewer?.id ?? null)} />
    </article>
  );
}
