// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

import { images } from "./images";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    displayName: text("display_name"),
    bio: text("bio"),
    avatarImageId: uuid("avatar_image_id").references(
      (): AnyPgColumn => images.id,
      { onDelete: "set null" },
    ),
    theme: text("theme", { enum: ["light", "dark", "system"] })
      .notNull()
      .default("system"),
    units: text("units", { enum: ["metric", "imperial"] })
      .notNull()
      .default("metric"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check(
      "users_email_normalised",
      sql`${t.email} = lower(btrim(${t.email})) AND length(${t.email}) > 0`,
    ),
    check("users_username_format", sql`${t.username} ~ '^[a-z0-9_]{3,30}$'`),
    check(
      "users_display_name_length",
      sql`char_length(${t.displayName}) <= 60`,
    ),
    check("users_bio_length", sql`char_length(${t.bio}) <= 500`),
    check(
      "users_theme_allowed",
      sql`${t.theme} IN ('light', 'dark', 'system')`,
    ),
    check("users_units_allowed", sql`${t.units} IN ('metric', 'imperial')`),
  ],
);
