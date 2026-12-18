// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { index, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core";
import { recipes } from "./recipes";
import { users } from "./users";

// The primary key (user_id, recipe_id) means a user can like or favourite a recipe only once.
const reaction = {
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  recipeId: uuid("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
};

export const likes = pgTable("likes", reaction, (t) => [
  primaryKey({ columns: [t.userId, t.recipeId] }),
  index("likes_recipe_id_idx").on(t.recipeId),
]);

export const favourites = pgTable("favourites", reaction, (t) => [
  primaryKey({ columns: [t.userId, t.recipeId] }),
  index("favourites_recipe_id_idx").on(t.recipeId),
]);
