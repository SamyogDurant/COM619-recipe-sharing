# Forkful

A recipe-sharing web application built for the COM619 DevOps group project at Solent University.

Guests can browse public recipes. Registered users can create, edit and delete their own recipes (ingredients, steps, photos and a public/private setting), like and favourite recipes, comment, and set preferences such as dark mode and units.

## Team

- Samyog
- Dashiel Mutanhaurwa

## Links

- Live application: _added after the first deployment_
- Repository: https://github.com/SamyogDurant/COM619-recipe-sharing

## Tech stack

- [Next.js](https://nextjs.org/) (React, TypeScript) for the client and server
- PostgreSQL ([Neon](https://neon.tech/)) in production
- [Vercel](https://vercel.com/) for hosting and continuous deployment

## Getting started

Requires Node.js 22.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No database install is needed: locally the app uses [PGlite](https://pglite.dev/) (Postgres running inside Node), stored in `.pglite/`. See [docs/architecture.md](docs/architecture.md).

| Command | What it does |
|---|---|
| `npm run dev` | Applies migrations, then starts the dev server |
| `npm run lint` | Checks code with ESLint |
| `npm run typecheck` | Checks types with TypeScript |
| `npm test` | Runs unit and integration tests (Vitest) |
| `npm run test:coverage` | Runs tests with a coverage report in `coverage/` |
| `npm run db:generate` | Creates a SQL migration after a schema change |
| `npm run db:migrate` | Applies migrations to the current database |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for our workflow, code style, design guide and definition of done.

## Licence

Licensed under the [Apache License, Version 2.0](LICENSE). See [NOTICE](NOTICE).
