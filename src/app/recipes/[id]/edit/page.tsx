// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { getRecipe } from "@/server/recipes";
import { RecipeForm } from "../../new/recipe-form";
import { updateRecipeAction } from "../actions";

export const metadata: Metadata = { title: "Edit recipe" };

export default function EditRecipePage(props: PageProps<"/recipes/[id]/edit">) {
  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Edit recipe</h1>
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <EditForm params={props.params} />
      </Suspense>
    </main>
  );
}

async function EditForm({ params }: Pick<PageProps<"/recipes/[id]/edit">, "params">) {
  await connection();
  const { id } = await params;
  const user = await requireUser();
  const recipe = await getRecipe(getDb(), id, user.id);
  // Someone else's recipe looks the same as a missing one.
  if (!recipe || !recipe.isAuthor) notFound();

  return (
    <RecipeForm
      action={updateRecipeAction.bind(null, recipe.id)}
      submitLabel="Save changes"
      initial={{
        title: recipe.title,
        description: recipe.description ?? "",
        servings: recipe.servings?.toString() ?? "",
        prepMinutes: recipe.prepMinutes?.toString() ?? "",
        cookMinutes: recipe.cookMinutes?.toString() ?? "",
        ingredients: recipe.ingredients
          .map((ing) => [ing.quantity, ing.unit, ing.name].filter(Boolean).join(" "))
          .join("\n"),
        steps: recipe.steps.join("\n"),
        visibility: recipe.visibility,
        hasPhoto: recipe.imageId !== null,
      }}
    />
  );
}
