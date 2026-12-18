// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

"use client";

import { useActionState } from "react";
import { createRecipeAction, type FormState } from "./actions";

const field =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900";
const label = "block text-sm font-medium";

export function RecipeForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createRecipeAction, { error: null });

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {state.error}
        </p>
      )}
      <div>
        <label htmlFor="title" className={label}>
          Title
        </label>
        <input id="title" name="title" required minLength={3} maxLength={120} className={field} />
      </div>
      <div>
        <label htmlFor="description" className={label}>
          Description <span className="text-stone-500">(optional)</span>
        </label>
        <textarea id="description" name="description" rows={2} maxLength={2000} className={field} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label htmlFor="servings" className={label}>
            Servings
          </label>
          <input id="servings" name="servings" type="number" min={1} max={100} className={field} />
        </div>
        <div>
          <label htmlFor="prepMinutes" className={label}>
            Prep (min)
          </label>
          <input id="prepMinutes" name="prepMinutes" type="number" min={0} max={1440} className={field} />
        </div>
        <div>
          <label htmlFor="cookMinutes" className={label}>
            Cook (min)
          </label>
          <input id="cookMinutes" name="cookMinutes" type="number" min={0} max={1440} className={field} />
        </div>
      </div>
      <div>
        <label htmlFor="ingredients" className={label}>
          Ingredients <span className="text-stone-500">(one per line, e.g. “200 g flour”)</span>
        </label>
        <textarea id="ingredients" name="ingredients" rows={5} required className={field} />
      </div>
      <div>
        <label htmlFor="steps" className={label}>
          Method <span className="text-stone-500">(one step per line)</span>
        </label>
        <textarea id="steps" name="steps" rows={5} required className={field} />
      </div>
      <div>
        <label htmlFor="photo" className={label}>
          Photo <span className="text-stone-500">(JPEG, PNG or WebP, up to 1 MB)</span>
        </label>
        <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 text-sm" />
      </div>
      <fieldset>
        <legend className={label}>Who can see it?</legend>
        <div className="mt-1 flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="visibility" value="public" defaultChecked /> Everyone
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="visibility" value="private" /> Only me
          </label>
        </div>
      </fieldset>
      <button
        disabled={pending}
        className="rounded-lg bg-amber-600 px-5 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Publish recipe"}
      </button>
    </form>
  );
}
