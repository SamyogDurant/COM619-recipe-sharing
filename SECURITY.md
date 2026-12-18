# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Instead, use GitHub's private
[Report a vulnerability](https://github.com/SamyogDurant/COM619-recipe-sharing/security/advisories/new)
form, and we will respond as soon as we can.

## How we protect the project

| Measure | What it does |
|---|---|
| Branch ruleset on `main` | No direct pushes; every change needs a reviewed pull request |
| CI dependency audit | `npm audit --audit-level=high` fails the build on high or critical vulnerabilities |
| Dependabot | Weekly pull requests to update vulnerable or outdated npm packages and GitHub Actions |
| CodeQL | Static analysis of our TypeScript on every pull request and weekly |
| Secret scanning and push protection | GitHub blocks pushes that contain API keys or passwords |
| Secrets in Vercel | `DATABASE_URL` and `SESSION_SECRET` are stored as sensitive environment variables, never in the repository |
