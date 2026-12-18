# Contributing to Forkful

How we work on this project: the workflow, the code style and the design rules.
If something here stops matching how we actually work, change this file in a pull request.

## 1. Workflow

We use **GitHub Flow**. `main` is always deployable: every merge goes straight to production on Vercel.

1. **Pick an issue** on the [Kanban board](https://github.com/SamyogDurant/COM619-recipe-sharing/projects), assign yourself and move it to **In Progress**.
   No issue, no work: if something needs doing, create an issue first.
2. **Create a branch** from an up-to-date `main`:

   ```powershell
   git switch main
   git pull
   git switch -c feature/12-comments
   ```

3. **Commit small and often** (see [commit messages](#3-commit-messages)).
4. **Open a pull request** that says `Closes #12` and request a review from the other team member.
   Move the card to **In Review**.
5. **Merge** with **Squash and merge** once it is approved and CI is green, then delete the branch.
   The issue closes and the card moves to **Done** automatically.

### Branch names

`<type>/<issue number>-<short-description>`, lower case with dashes:

| Type | Use for | Example |
|---|---|---|
| `feature/` | New functionality | `feature/6-recipes` |
| `fix/` | Bug fixes | `fix/31-search-paging` |
| `docs/` | Documentation only | `docs/22-report` |
| `ci/` | Pipelines and tooling | `ci/github-actions` |
| `chore/` | Dependencies and housekeeping | `chore/dependency-updates` |

## 2. Rules enforced on `main`

These are enforced by a GitHub ruleset, so they cannot be skipped:

- Changes reach `main` only through a pull request.
- **One approval** from the other team member is required. You cannot approve your own PR.
- Pushing new commits **dismisses earlier approvals**, so the reviewer always approves the final code.
- **All review conversations must be resolved.**
- These CI checks must pass: **Code Quality and Build**, **Unit and Integration Tests**, **End-to-End Acceptance Tests** and **Dependency Security Audit**.
- Force pushes to `main` and deleting `main` are blocked.

## 3. Commit messages

- One logical change per commit.
- A short summary in the **imperative mood**, under about 72 characters: *Add recipe search*, not *Added recipe search*.
- A [Conventional Commits](https://www.conventionalcommits.org/) prefix is encouraged: `feat:`, `fix:`, `test:`, `ci:`, `docs:`, `chore:`, optionally with a scope such as `feat(auth):`.
- Explain *why* in the body when it isn't obvious from the change.
- Never commit secrets. `.env*` files are git-ignored; real values live only in Vercel.

## 4. Code reviews

As the **author**:

- Keep PRs small enough to review in about 15 minutes.
- Fill in the PR template, including how you tested the change.
- Reply to every comment, push the fix, then resolve the conversation.

As the **reviewer**:

- Review within an hour of being asked; you are the other person's bottleneck.
- Open the **Vercel preview link** and try the change, not just read the diff.
- Check: does it meet the issue's "Done when"? Are there tests? Any security problems (unchecked input, missing auth checks, secrets)? Is it readable?
- Comment on the line you mean. Ask questions rather than give orders, and say clearly whether a comment blocks merging.
- Choose **Approve** only when you would be happy for the change to go live now.

## 5. Code style

ESLint (`npm run lint`) and TypeScript (`npm run typecheck`) run in CI and must pass. In addition:

- **TypeScript strict mode.** Avoid `any`; validate all outside input with **zod** schemas.
- **Licence header.** Every source file starts with:

  ```ts
  // SPDX-License-Identifier: Apache-2.0
  // Copyright 2026 Samyog and Dashiel Mutanhaurwa
  ```

- **Where code lives:**

  | Folder | Contents |
  |---|---|
  | `src/app/` | Pages, layouts, Server Actions and API route handlers only: no business logic |
  | `src/server/` | Business logic shared by pages and the API (validation, permissions, queries) |
  | `src/db/` | Database connection and Drizzle schema (one file per table group) |
  | `src/lib/` | Small shared helpers (auth, logging, version) |
  | `src/components/` | Reusable UI components |
  | `tests/unit`, `tests/integration`, `tests/e2e` | Vitest unit tests, Vitest + PGlite database tests, Playwright browser tests |

- **Security in every handler:** check the signed-in user inside each Server Action and API route
  (`requireUser()` / `getCurrentUser()`), not only on the page. Private data returns **404**, not 403, so its existence is not revealed.
- **API errors** use the agreed format, `{ "error": { "code", "message", "details" } }`, with the codes in
  [`docs/architecture.md`](docs/architecture.md#7-errors).
- **Logging:** use `logger` from `src/lib/logger.ts`, never `console.log`, in application code. Log events and IDs, never passwords, tokens or personal data.
- **Database changes:** edit the schema, then run `npm run db:generate` to create a migration and commit it in the same PR. One migration per PR; never edit a migration that has been merged.

## 6. Testing

- New logic needs **unit or integration tests**; new user-facing flows need a **Playwright** test.
- Integration tests use a fresh in-memory PGlite database per file, so they never touch real data.
- CI fails if coverage of `src/server`, `src/db` and `src/lib` drops below the thresholds in `vitest.config.mts`.
- Run everything locally before asking for review:

  ```powershell
  npm run lint
  npm run typecheck
  npm test
  npx playwright test
  ```

## 7. Design guide

A simple, warm and readable look, built with Tailwind CSS utility classes.

| Element | Rule |
|---|---|
| Colours | Neutral **stone** greys for text and backgrounds; **amber** (`amber-600`, hover `amber-700`) for primary actions and links; **red** only for errors |
| Dark mode | Every colour has a `dark:` variant |
| Typography | Geist Sans; page titles `text-3xl font-bold tracking-tight`; body text at least 16px |
| Layout | Content in a centred `max-w-5xl` column; recipe grid 1 / 2 / 3 columns on mobile / tablet / desktop |
| Shapes | Rounded corners (`rounded-lg` for controls, `rounded-xl` for cards) and subtle borders rather than heavy shadows |
| Buttons | One primary (amber) action per screen; disable it and show progress text ("Saving…") while submitting |

**Accessibility** (aim for WCAG 2.2 AA):

- Every form field has a visible `<label>`; group related options in a `<fieldset>` with a `<legend>`.
- Errors are shown in text with `role="alert"`, not by colour alone.
- Images have meaningful `alt` text, or `alt=""` when decorative.
- Use real headings in order (`h1` → `h2`) and real links and buttons, so everything works with a keyboard.
- Text contrast of at least 4.5:1.

## 8. Definition of done

An issue is **Done** when:

- [ ] it meets the issue's "Done when" criteria;
- [ ] it has tests and all CI checks pass;
- [ ] it has been reviewed and approved by the other team member;
- [ ] it is merged to `main` and works on the live site;
- [ ] any documentation (README, `docs/architecture.md`) is updated.
