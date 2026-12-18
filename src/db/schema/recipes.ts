// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { images } from "./images";
import { users } from "./users";

export const recipes = pgTable(
  "recipes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    visibility: text("visibility", { enum: ["public", "private"] })
      .notNull()
      .default("public"),
    servings: integer("servings"),
    prepMinutes: integer("prep_minutes"),
    cookMinutes: integer("cook_minutes"),
    imageId: uuid("image_id").references(() => images.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("recipes_public_created_idx").on(t.visibility, t.createdAt),
    index("recipes_author_idx").on(t.authorId),
    check("recipes_title_length", sql`char_length(${t.title}) BETWEEN 3 AND 120`),
    check("recipes_description_length", sql`char_length(${t.description}) <= 2000`),
    check("recipes_visibility_allowed", sql`${t.visibility} IN ('public', 'private')`),
    check("recipes_servings_range", sql`${t.servings} BETWEEN 1 AND 100`),
    check("recipes_prep_range", sql`${t.prepMinutes} BETWEEN 0 AND 1440`),
    check("recipes_cook_range", sql`${t.cookMinutes} BETWEEN 0 AND 1440`),
  ],
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    quantity: text("quantity"),
    unit: text("unit"),
  },
  (t) => [
    primaryKey({ columns: [t.recipeId, t.position] }),
    check("recipe_ingredients_name_length", sql`char_length(${t.name}) BETWEEN 1 AND 120`),
  ],
);

export const recipeSteps = pgTable(
  "recipe_steps",
  {
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    instruction: text("instruction").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.recipeId, t.position] }),
    check("recipe_steps_instruction_length", sql`char_length(${t.instruction}) BETWEEN 1 AND 1000`),
  ],
);
