# AI Models Comparator

Software Engineering Project — ESILV A4 (2026-2027).
Made by Vivien GRUEL, Noé WALES, Valentin GEMPP and Maxence TESSIER.

Web application that compares AI models with two rankings: benchmarks and community votes.
Specifications: `docs/BRD`, `docs/SRS`, `docs/SDD`.

## Status

Implemented, with fictional demo data:

- model catalogue (`/models`), model pages (`/models/:slug`) and the full models CRUD;
- benchmark scores CRUD (`/api/benchmarks`);
- ranking page (`/ranking`) with the benchmarks / community toggle (ranks stay empty, see [Limits](#limits));
- live and saved comparisons of 2 to 10 models (API only);
- model suggestions (API only, Lab 5/6 exercise).

Not implemented yet: rankings computation, accounts, votes, comments, news, administration, imports.
The work plan is in [`PLAN.md`](PLAN.md).

## Stack

npm workspaces, all in TypeScript:

- `backend/` — Node.js + Express 5, TypeORM + PostgreSQL
- `frontend/` — React + Vite + React Router + Tailwind CSS
- `shared/` — types shared by the backend and the frontend (no runtime code)

## Pages

| Route           | Content                                                |
| --------------- | ------------------------------------------------------ |
| `/`             | Home page                                              |
| `/models`       | Labs in alphabetical order, with their models          |
| `/models/:slug` | Model header, ranks, benchmark scores, community block |
| `/ranking`      | Benchmarks or community ranking, unranked models below |
| `/compare`      | Compare 2 to 10 models side by side, saved comparisons |
| `/suggestions`  | List, submit and delete model suggestions              |
| `/news`         | Latest AI news from imported RSS feeds                 |

React component props are statically typed with TypeScript interfaces, so `prop-types` is not needed.

## API

Interactive documentation: Swagger UI at `/api-docs`, specification at `GET /api/openapi.json`.

| Method                 | Route                        | Description                                                              |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------ |
| `GET`                  | `/api/health`                | The API process answers                                                  |
| `GET`                  | `/api/labs`                  | Labs and their models, alphabetical order                                |
| `GET`, `POST`          | `/api/models`                | List models (optional `?lab=` filter), create a model in an existing lab |
| `GET`, `PUT`, `DELETE` | `/api/models/:slug`          | Model detail with scores, update, delete (`409` if it still has scores)  |
| `GET`, `POST`          | `/api/benchmarks`            | List or create benchmark scores                                          |
| `GET`, `PUT`, `DELETE` | `/api/benchmarks/:id`        | One score; `id` is `<modelId>-<benchmarkId>`                             |
| `GET`                  | `/api/rankings`              | `?type=benchmark` or `?type=community`                                   |
| `GET`                  | `/api/comparisons`           | `?models=slug1,slug2,...` (2 to 10 distinct models)                      |
| `GET`, `POST`          | `/api/saved-comparisons`     | List or create saved comparisons                                         |
| `GET`, `PUT`, `DELETE` | `/api/saved-comparisons/:id` | One saved comparison                                                     |
| `GET`, `POST`          | `/api/model-suggestions`     | List or create model suggestions                                         |
| `GET`, `PUT`, `DELETE` | `/api/model-suggestions/:id` | One model suggestion                                                     |

## Requirements

- **Node.js 22** (≥ 22.22, < 23). `npm install` refuses other versions (`engine-strict`).
  Check with `node -v`. The project does not require a version manager: install Node 22 from
  [nodejs.org](https://nodejs.org/), or, if you already use one (nvm, fnm, Volta…),
  select the version written in `.nvmrc`.
- Docker with Docker Compose (for PostgreSQL 17, and for the integration tests).

## Setup

```sh
cp .env.example .env   # then change POSTGRES_PASSWORD and JWT_SECRET
npm install
```

## Run

```sh
npm run db:up          # starts PostgreSQL 17 and waits until it is healthy
npm run db:migrate     # applies the TypeORM migrations
npm run db:seed        # fictional demo data + admin account (ADMIN_EMAIL); safe to run again
npm run dev:backend    # API on http://localhost:3000 (API_PORT)
npm run dev:frontend   # http://localhost:5173, /api is proxied to the API
```

`npm run db:stop` stops the database. Data is kept in the `pgdata` Docker volume.

## Checks

```sh
npm run typecheck
npm run lint
npm run format:check
npm test               # unit and component tests
npm run test:integration   # API + migrations + seed on a throwaway PostgreSQL container (needs Docker)
npm run build
npm run check          # all of the above except the integration tests
```

## Database configuration (Lab 7)

The project retains PostgreSQL 17 and TypeORM for Lab 7, as confirmed by the project team. No migration to MongoDB Atlas is planned.

Copy `.env.example` to `.env` at the repository root. Never commit the real
`.env` file or share its password.

| Variable            | Purpose                   | Local example            |
| ------------------- | ------------------------- | ------------------------ |
| `POSTGRES_HOST`     | PostgreSQL server address | localhost                |
| `POSTGRES_PORT`     | Database TCP port         | 5432                     |
| `POSTGRES_DB`       | Database name             | ai_models_comparator     |
| `POSTGRES_USER`     | Database login            | aimc                     |
| `POSTGRES_PASSWORD` | Database password         | Choose a strong password |
| `API_PORT`          | Express listening port    | 3000                     |
| `JWT_SECRET`        | Signs the session cookies | 32 random characters min |
| `ADMIN_EMAIL`       | Admin created by the seed | admin@example.com        |
| `ADMIN_PASSWORD`    | Its password              | Choose a strong password |

Reads are public. Writing requires a session cookie (`POST /api/auth/login`):
saved comparisons and suggestions need a logged-in user, the catalogue
(models, labs, benchmark scores, sources) an admin.

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`
if needed. Start the database with `npm run db:up`, apply migrations with
`npm run db:migrate` and optionally load demo data with `npm run db:seed`.

The backend loads these values through `readDbConfig` and initializes a
TypeORM DataSource on startup. If connecting to an existing PostgreSQL server,
replace the host, port and credentials and skip the Docker startup command.
Use a database dedicated to development; never seed a production database.
Changing credentials in an already initialized Docker volume does not
automatically change the stored PostgreSQL credentials.

## Database changes

The schema only changes through TypeORM migrations (`synchronize` is disabled).
After changing an entity, apply the existing migrations (`npm run db:migrate`), generate the new one,
then register it in `backend/src/db/migrations/index.ts`:

```sh
npm run migration:generate -w backend -- src/db/migrations/<Name>
```

TypeORM compares the entities with the database it is connected to. If nothing changed, it writes no file
and exits with code 1 ("No changes in database schema were found"). On an empty database, it generates the
whole schema again: always run it on a database that is up to date.

## Limits

- `GET /api/health` only says that the API process answers. It does not check the database.
- All labs, models, benchmarks and scores come from the demo seed and are fictional
  (`backend/src/db/seed/demo-data.ts`, described at `/demo-source.html`). No real source is imported yet.
- Benchmark scores must be finite percentages between 0 and 100. This is checked in the application
  (`backend/src/catalog/percentage.ts`) before the seed writes anything, **not** by PostgreSQL:
  the `scores.value` column (`NUMERIC(5,2)`) has no `CHECK` constraint yet, and values with more than
  two decimals are rounded by the column.
- Aggregated scores and ranks stay empty until the ranking computation exists: the pages show
  "Not ranked" and "No votes yet".
- Write routes (`POST`, `PUT`, `DELETE`) have no authentication yet: anybody can call them.

## Lab 6 - Saved comparisons (SCRUM-8, Maxence)

Run npm run db:migrate before starting the API. A saved comparison contains
an integer id, a name (1-100 characters), and 2-10 distinct catalogue model
slugs in selection order.

- GET /api/saved-comparisons lists saved selections.
- GET /api/saved-comparisons/:id retrieves one selection.
- POST /api/saved-comparisons creates a selection (201 and Location).
- PUT /api/saved-comparisons/:id replaces its name and models (200).
- DELETE /api/saved-comparisons/:id deletes it (204).

POST and PUT accept {"name":"Demo","models":["aurora-atlas-demo","aurora-lumen-2-demo"]}.
Invalid input returns 400; an unknown comparison or model returns 404.
Selections are shared demo resources. Their stored slugs represent the selection,
while GET /api/comparisons?models=... retrieves current model measurements.
If a catalogue model is later removed, its saved slug remains in the selection;
update the selection before requesting a live comparison.

The automated CRUD tests cover creation, reading, replacement, deletion,
invalid input, missing resources and IDs after deletion. Swagger at /api-docs
provides executable requests. These endpoints are persistent through TypeORM.

## External imports (SCRUM-15, SCRUM-24, SCRUM-25)

Apply the migrations, then set `ENABLE_EXTERNAL_IMPORTS=true` in the root
`.env` and start the backend. The scheduler runs on startup, every 24 hours
for benchmark data and every 6 hours for news. Leave this setting false for
local development without external network access.

- Benchmark source: Hugging Face Open LLM Leaderboard v2, archived dataset
  https://huggingface.co/datasets/open-llm-leaderboard/contents (dataset viewer API).
  Only raw accuracy proportions are converted to percentages; normalized
  display scores are excluded. This archived dataset is not a live frontier-model ranking.
  Dataset license, redistribution permission and benchmark-specific interpretation
  must be reviewed before production publication.
- News source: https://huggingface.co/blog/feed.xml (RSS). Only title, URL,
  publication date and source are stored; articles remain on the original site.
- Unknown model names are stored as source-specific aliases, never automatically
  created as catalogue models. An administrator must link aliases to verified models.
- Source failures retain the previous imported records; the source records its
  last successful import and last error.
- Public news is available at `GET /api/news` and `/news`.

Imports use the shared benchmark ranking service. Acceptance targets (30 real models, 5 labs,
80% ranked) require an approved catalogue and administrator alias mapping; they
are not established by this branch. No fabricated benchmark values are seeded.
