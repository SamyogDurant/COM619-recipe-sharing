# Forkful stand-up notes

**COM619 DevOps** · [Issue #21](https://github.com/SamyogDurant/COM619-recipe-sharing/issues/21) · 17–18 December 2026  
**Team** · Samyog Tumbapo (@SamyogDurant) and Dashiel Mutanhaurwa (@637Dash)

We reconstructed these updates from our pull requests, review threads, test results and deployment records. The dates indicate when we worked on each sprint. We grouped the work by sprint goal because some tasks overlapped.

## Sprint 1 · Foundations · 17–18 December

**Goal** — Get a minimal application online and establish how we would build, test and review changes.

- **Samyog** set up the database, migrations and Vercel deployment. The project used PGlite locally and Neon PostgreSQL for hosted environments.
- **Dashiel** set up GitHub Actions and reviewed the database configuration. He flagged the risk of silently using local storage if a production deployment lacked its database URL. Samyog recorded the follow-up under [#5](https://github.com/SamyogDurant/COM619-recipe-sharing/issues/5).

**Blocker and resolution** — TypeScript could not find `LayoutProps` on a clean CI runner. Locally, Next.js had already generated the route types. Dashiel added `npx next typegen` before the TypeScript check.

**Next steps** — Dashiel to provide the user and authentication functions agreed in the API contract. Samyog to use that interface to connect recipes to their authors.

[Architecture agreement #24](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/24) · [CI work #26](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/26) · [Database review #27](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/27)

## Sprint 2 · Core journeys · 18 December

**Goal** — Let visitors browse and search recipes while we developed account features in parallel.

- **Samyog** worked on recipe creation, photos, search and visibility. He also added monitoring for the home page, health endpoint and metrics endpoint.
- **Dashiel** implemented the users table and provided temporary versions of `getCurrentUser()` and `requireUser()`. Samyog could use those functions before login was complete.

**Blocker and resolution** — CodeQL flagged website response data flowing into the monitoring job summary. Samyog restricted the summary to check names, paths, timings and outcomes. Response details stayed in the console log.

**Next steps** — Dashiel to replace the temporary functions with authenticated sessions. Samyog to finish recipe editing, likes and favourites. Both to check what a second account could see and change.

[Monitoring review #32](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/32) · [Authentication interface #33](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/33)

## Sprint 3 · Integration and release · 18 December

### Accounts and previews

- **Dashiel** completed registration, login, logout, profile photos and account preferences. Two accounts viewing the same recipe saw 200 g and 7.05 oz of flour respectively.
- **Samyog** reviewed password validation. Dashiel explained why the 72-byte bcrypt limit requires checking the encoded length of multibyte passwords.

**Blocker and resolution** — The profile preview failed before the build because Neon had reached its database branch limit. We cleared unused preview branches from merged work and retried the deployment.

**Next steps** — Dashiel to integrate comments with the latest recipe changes. Samyog to review the combined changes before merging.

[Authentication review #36](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/36) · [Profiles and preferences #38](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/38)

### Comments and release checks

- **Dashiel** added comment creation, editing and deletion. The comments branch passed 59 Vitest tests across 11 files. A second account could read another user’s comment without seeing the Edit or Delete controls.
- **Samyog** merged the comments pull request into `main`. All four CI jobs passed on `d6e2ab6`, and the live health endpoint reported the same version with the database up.

**Blockers and resolutions**

1. Both the social and comments branches had generated migration `0003`. We kept `0003_social.sql`, combined the schema exports and regenerated comments as `0004_comments.sql`.
2. Playwright found two Delete buttons on the recipe page. Dashiel scoped the test to the recipe comments list. All nine browser tests then passed locally in 36.5 seconds.

**Follow-up** — Dashiel traced four moderate audit findings to a development dependency. The production-only audit returned zero findings. We avoided a breaking Drizzle Kit downgrade and still need to check for a compatible update. Both team members should review the [final report #22](https://github.com/SamyogDurant/COM619-recipe-sharing/issues/22) against the release evidence.

[Comments and merge #41](https://github.com/SamyogDurant/COM619-recipe-sharing/pull/41) · [Dependency investigation #25](https://github.com/SamyogDurant/COM619-recipe-sharing/issues/25) · [Production health](https://com-619-recipe-sharing.vercel.app/api/health)

## Retrospective

Agreeing the authentication interface early let us work in parallel. We missed a similar dependency in the shared migration journal. Next time we would update from `main` before generating migrations and check their order during review.

With only two developers, a pending review could hold up the whole team. We would start earlier, hold weekly check-ins and review waiting changes before opening another branch.
