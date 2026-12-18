// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { createRecipeAction } from "./actions";
import { RecipeForm } from "./recipe-form";

export const metadata: Metadata = { title: "New recipe" };

export default function NewRecipePage() {
  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Share a recipe</h1>
      <Suspense fallback={<p className="text-stone-500">Loading…</p>}>
        <SignedInForm />
      </Suspense>
    </main>
  );
}

async function SignedInForm() {
  await connection(); // depends on who is signed in, so never prerender it
  await requireUser(); // guests are sent to /login
  return <RecipeForm action={createRecipeAction} />;
}
