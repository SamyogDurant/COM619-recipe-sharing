// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import Image from "next/image";
import Link from "next/link";
import type { RecipeSummary } from "@/server/recipes";

export function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  return (
    <li>
      <Link
        href={`/recipes/${recipe.id}`}
        className="group block overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="aspect-[4/3] bg-amber-50 dark:bg-stone-800">
          {recipe.imageId ? (
            <Image
              src={`/api/images/${recipe.imageId}`}
              alt=""
              width={400}
              height={300}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl" aria-hidden>
              🍽️
            </div>
          )}
        </div>
        <div className="p-4">
          <h2 className="font-semibold text-stone-900 group-hover:text-amber-700 dark:text-stone-100">
            {recipe.title}
          </h2>
          {recipe.description && (
            <p className="mt-1 line-clamp-2 text-sm text-stone-600 dark:text-stone-400">{recipe.description}</p>
          )}
          <p className="mt-2 text-xs text-stone-500">by {recipe.authorDisplayName ?? recipe.authorUsername}</p>
        </div>
      </Link>
    </li>
  );
}
