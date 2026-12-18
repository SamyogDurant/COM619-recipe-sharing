// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samyog and Dashiel Mutanhaurwa

// Every table lives in its own file, owned as agreed in docs/architecture.md (section 4):
//   users.ts, comments.ts  -> Dashiel (issues #3 and #12)
//   recipes.ts, images.ts  -> Samyog  (issues #6 and #7)
// When you add a file, re-export it here, e.g. `export * from "./users";`
// then run `npm run db:generate` to create its migration.

export * from "./users";
export * from "./images";
export * from "./recipes";
export * from "./comments";
