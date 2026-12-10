# dbnit

Find weak spots in your database before they hurt.

dbnit is a public catalog of database checks (rules, agent skills, AI checks and packs) with a copy-paste install command for each module and a setup page per AI tool. A planned schema analyzer will take pasted SQL DDL and return findings with severity, an explanation and a ready SQL fix.

Status: course project "Web programming", labs 1–10 done and deployed. The catalog, sign-in and admin editing work on the live site; the analyzer is not built yet.

## Links

- Live app (client): <https://dbnit.netlify.app>
- API (server): <https://dbnit.onrender.com/api/v1/modules> (the client reaches it through the Netlify proxy at `/api/v1`)
- Versions signpost: <https://ksusy.github.io/dbnit/>
- Repository: <https://github.com/ksusy/dbnit>
- Lab versions on GitHub Pages: see [Lab reports](#lab-reports)

## Features

- Catalog of modules with kind and category filters, text search and a details dialog.
- Install command per module; select several modules and copy one combined command.
- Platforms page with a setup card per tool.
- Registration and sign-in (session in an httpOnly cookie).
- Admin-only create, edit and delete of modules.
- Light and dark theme.
- Read-only copies of every lab on GitHub Pages: they have no API, so editing is hidden there.

## Architecture

```mermaid
flowchart LR
    B[Browser] --> N[Netlify: static client + /api proxy]
    N --> R[Render: Express API]
    R --> P[(Neon PostgreSQL)]
    B2[Browser, local] --> V[Vite dev server + /api proxy]
    V --> E[Express API :3000]
    E --> D[(Docker PostgreSQL)]
```

The browser only talks to one origin (Netlify in production, Vite locally). That origin forwards `/api/*` to the Express API, so the session cookie stays first-party and CORS is not needed in the browser. The API is layered: route, controller, service, repository. Input is checked with Zod; the Zod schemas for modules and credentials are shared by the client and the server. SQL is always parameterized.

| Part | Tech |
| --- | --- |
| Client | React 19, React Router 7 (`HashRouter`), TypeScript, Vite, Zod |
| API | Node.js, Express 5, TypeScript, Zod, `pg`, node-pg-migrate, jose (JWT), bcryptjs, helmet |
| Database | PostgreSQL (Neon in production) |
| Tooling | ESLint, Prettier, husky + lint-staged, GitHub Actions |
| Hosting | Netlify (client), Render (API), Neon (database), GitHub Pages (lab copies) |

## Project structure

```text
client/                  Vite + React site
  src/components/        UI pieces: header, cards, filters, modal, form
  src/pages/             Route pages: home, catalog, platforms, login, 404
  src/hooks/             Shared hooks (fetching)
  src/css/               Design tokens and styles
  public/data/           modules.json: seed data and the read-only fallback
server/                  Express API
  src/routes/            URL -> controller
  src/controllers/       HTTP in/out
  src/services/          Business rules
  src/repositories/      SQL
  src/middleware/        Error handler, logger, 404, admin check
  src/schemas/           Zod schemas (shared with the client)
  src/db/                Pool, seed and promote-admin scripts
  migrations/            SQL migrations (node-pg-migrate)
  requests/              Bruno API collection
docs/                    Lab reports (Ukrainian) and screenshots
.github/workflows/       ci.yml (checks), pages.yml (publish to gh-pages)
netlify.toml             Live client build, /api proxy, security headers
```

## Getting started

Prerequisites: Node.js 22.9 or newer (24 is used in CI and deployment), Git, and Docker or a local PostgreSQL.

1. Clone and turn on the commit message template:

   ```sh
   git clone https://github.com/ksusy/dbnit.git
   cd dbnit
   git config commit.template .gitmessage
   ```

2. Install the API (the client is installed separately in step 7):

   ```sh
   cd server
   npm ci
   cp .env.example .env
   ```

3. Fill `server/.env` (see [Environment variables](#environment-variables)). A random `JWT_SECRET` can come from:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Start PostgreSQL. With Docker (the connection string is then `postgres://dbnit:<password>@localhost:5434/dbnit`):

   ```sh
   docker run -d --name dbnit-postgres -e POSTGRES_USER=dbnit -e POSTGRES_PASSWORD=<password> -e POSTGRES_DB=dbnit -p 127.0.0.1:5434:5432 -v dbnit-pgdata:/var/lib/postgresql postgres:18
   ```

   With a local PostgreSQL instead, create the database once (`createdb dbnit`) and use the port yours really listens on (5432 or 5433 are common), for example `postgres://postgres:<password>@localhost:5432/dbnit`.

5. Create the tables and fill the catalog (the seed reads `client/public/data/modules.json` and skips existing slugs, so it is safe to repeat):

   ```sh
   npm run migrate -- up
   npm run seed
   ```

   `npm run migrate -- down` rolls the last migration back.

6. Start the API at <http://localhost:3000/api/v1/modules>:

   ```sh
   npm run dev
   ```

7. In a second terminal, set up the client. Copy `client/.env.example` to `client/.env` and set `VITE_API_URL=/api`, then:

   ```sh
   cd client
   npm ci
   npm run dev
   ```

   Open <http://localhost:5173/dbnit/lab-10/>. Vite forwards `/api` to `http://localhost:3000`; if the API uses another port, start Vite with `VITE_PROXY_TARGET=http://localhost:<PORT>`. Without `VITE_API_URL` the catalog is read-only and loads `data/modules.json` with `fetch`; this is how the GitHub Pages copy works.

8. Make an admin. Register on the site (or `POST /api/v1/auth/register`), then in `server/`:

   ```sh
   npm run promote-admin -- <email>
   ```

   Now "Add a module" and the Edit and Delete buttons in the details dialog work.

## Environment variables

Real values live only in ignored `.env` files and in service settings, never in the repository.

| Variable | Where | Example / format | Purpose |
| --- | --- | --- | --- |
| `PORT` | `server/.env` | `3000` | Port the API listens on |
| `CORS_ORIGIN` | `server/.env`, Render | `http://localhost:5173` | Allowed browser origin: an origin only, no path or trailing slash |
| `DATABASE_URL` | `server/.env`, Render | `postgres://user:<password>@host:5432/dbnit` | PostgreSQL connection string (Neon: direct, `sslmode=require`) |
| `JWT_SECRET` | `server/.env`, Render | random string, 32+ characters | Signs session tokens (HS256) |
| `VITE_API_URL` | `client/.env`, `netlify.toml` | `/api` | API base for the client; unset = read-only catalog from `modules.json` |
| `VITE_PROXY_TARGET` | shell, dev only | `http://localhost:3000` | Where the Vite dev server forwards `/api` |
| `NODE_VERSION` | Render, `netlify.toml` | `24` | Node version of the host build |

The API refuses to start if `PORT`, `CORS_ORIGIN`, `DATABASE_URL` or `JWT_SECRET` is missing or invalid.

## Scripts

Run these in the folder named in the first column.

| Folder | Script | What it does |
| --- | --- | --- |
| `server/` | `npm run dev` | API with auto-reload (`tsx watch`) |
| `server/` | `npm run build` | Type-check and compile to `dist/` |
| `server/` | `npm start` | Run the compiled API |
| `server/` | `npm run migrate -- up` / `down` | Apply / roll back migrations |
| `server/` | `npm run seed` | Load modules from `client/public/data/modules.json` |
| `server/` | `npm run promote-admin -- <email>` | Give an account the ADMIN role |
| `server/` | `npm run lint` | ESLint (0 warnings) and Prettier check |
| `server/` | `npm run format` | Prettier write |
| `client/` | `npm run dev` | Vite dev server with the `/api` proxy |
| `client/` | `npm run build` | Type-check and production build to `dist/` |
| `client/` | `npm run preview` | Serve the production build |
| `client/` | `npm run lint` | ESLint (0 warnings) and Prettier check |
| `client/` | `npm run format` | Prettier write |

## API reference

Base path `/api/v1`. Bodies are JSON (at most 10 KB). Sessions use the `session` httpOnly cookie, set by register and login. Write routes on modules need an ADMIN account; the role is read from the database on every request.

| Method | Path | Auth | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/modules` | public | 200 `{ data, meta }` | 400 |
| POST | `/modules` | admin | 201 module, `Location` header | 401, 403, 409, 422 |
| GET | `/modules/:slug` | public | 200 module | 404 |
| PATCH | `/modules/:slug` | admin | 200 module | 401, 403, 404, 422 |
| DELETE | `/modules/:slug` | admin | 204 | 401, 403, 404 |
| GET | `/categories` | public | 200 list of `{ slug, name, moduleCount }` | none |
| POST | `/auth/register` | public | 201 `{ email, role }`, sets cookie | 409, 422 |
| POST | `/auth/login` | public | 200 `{ email, role }`, sets cookie | 401, 422 |
| POST | `/auth/logout` | public | 204, clears cookie | none |
| GET | `/auth/me` | session | 200 `{ email, role }` | 401 |

Any route can also return 413 (body over 10 KB), 400 (body is not valid JSON) and 500. An unknown route returns 404.

`GET /modules` query parameters (unknown keys are ignored):

| Parameter | Values | Default |
| --- | --- | --- |
| `page` | integer >= 1 | `1` |
| `limit` | integer 1–100 | `20` |
| `q` | text, up to 100 characters; case-insensitive match in slug, summary and description | none |
| `category` | `structure`, `keys-relations`, `indexes`, `triggers-timestamps`, `constraints`, `naming`, `business-logic`, `packs` | none |
| `kind` | `RULE`, `SKILL`, `AI`, `PACK` | none |
| `sort` | `slug`, `-slug`, `createdAt`, `-createdAt` | `slug` |

The list response is `{ data: [module], meta: { page, limit, total, totalPages } }`. A module is `{ slug, kind, category, plan, summary, description, platforms, createdAt, updatedAt }`; `plan` is `FREE` or `VIP`, `platforms` is a non-empty list from `claude-code`, `codex`, `cursor`, `copilot`, `antigravity`. `POST` takes the writable fields (all required, no extra keys); `PATCH` takes any of them except `slug`, at least one. Credentials are `{ email, password }` with a password of at least 8 characters and at most 72 bytes.

Errors share one shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Request body is invalid", "details": [{ "field": "slug", "message": "..." }] } }
```

| Status | Meaning |
| --- | --- |
| 400 | Bad query string, malformed JSON, or a request that breaks a database rule |
| 401 | Not signed in, or wrong email or password |
| 403 | Signed in but not an admin |
| 404 | Module or route not found |
| 409 | Slug or email already exists |
| 413 | Body larger than 10 KB |
| 422 | Body is valid JSON but fails validation (`details` lists fields) |
| 500 | Unexpected error (details are logged, never sent) |

The same requests, with status checks, are in the Bruno collection `server/requests/`: open the folder in [Bruno](https://www.usebruno.com/), pick the `local` environment and run it against a fresh server. The requests go in order (create, change, delete). The collection logs in as the admin from `server/requests/environments/local.bru` (`adminEmail`, `adminPassword`): register that account once and promote it.

## Data model

| Entity | Table | Purpose |
| --- | --- | --- |
| Module | `modules` | One check, skill or pack in the catalog |
| Category | `categories` | Groups modules by topic |
| Platform | `platforms` | A tool a module works with |
| ModulePlatform | `module_platforms` | Join table: which modules work on which platforms |
| User | `users` | An account: unique lowercase email, bcrypt hash, role `FREE` or `ADMIN` |
| Connection | not built | A database a user wants to check (planned) |
| CheckRun | not built | One run of checks against a connection (planned) |
| Finding | not built | One problem found by a run, with a fix (planned) |

```mermaid
erDiagram
    categories ||--o{ modules : "groups"
    modules ||--o{ module_platforms : "works on"
    platforms ||--o{ module_platforms : "supports"
```

- `categories` 1 → N `modules`: every module has exactly one category (`category_id NOT NULL`). `ON DELETE RESTRICT`: a category that still has modules cannot be deleted.
- `modules` N ↔ M `platforms` through `module_platforms` (primary key `(module_id, platform_id)`, so a pair is stored once). `ON DELETE CASCADE` on `module_id`: deleting a module removes its platform links; `ON DELETE RESTRICT` on `platform_id`: a platform that modules still use cannot be deleted.
- `users` has no foreign keys yet; it only stores accounts and roles.

Module kinds: `RULE` (a deterministic check), `SKILL` (an agent skill to install), `AI` (AI-assisted analysis), `PACK` (a ready set of modules). The product roles are Guest, Free, VIP and Admin; only Free and Admin exist as account roles so far. The schema is in `server/migrations/`.

## Quality and security

- ESLint and Prettier with zero warnings in both packages; TypeScript strict, no `any`.
- A pre-commit hook (husky + lint-staged) lints and format-checks staged files.
- The CI workflow lints, type-checks and builds `server/` and `client/` on every push and pull request.
- API: helmet headers, 10 KB body limit, CORS limited to one origin, parameterized SQL, 5 s database `statement_timeout`.
- Passwords are hashed with bcrypt (cost 12); sessions are a signed JWT in an httpOnly, secure, SameSite=Lax cookie that lasts one day.
- Writes to the catalog are admin-only; the role is checked in the database, not read from the token.
- Netlify adds a Content-Security-Policy and other security headers (`netlify.toml`).
- The Bruno collection in `server/requests/` covers success and error cases.

## Publishing and deployment

Each push to a `lab-NN` branch runs a GitHub Actions workflow. Lab 1–5 branches copy static files; from lab 6 the workflow lints and builds the Vite client and publishes `client/dist`; from lab 8 it also lints and builds the server. The result goes into `gh-pages/lab-NN/` and the signpost page is rebuilt. Older versions stay frozen.

One-time setup after the first run: **Settings → Pages → Deploy from a branch → `gh-pages` / (root)**.

The live app has three parts. The browser only talks to Netlify: it forwards `/api/*` to the API, so the session cookie stays on one site.

| Part | Service | Settings |
| --- | --- | --- |
| Database | [Neon](https://neon.tech) (PostgreSQL) | Create a project, copy the direct (not pooled) connection string with `sslmode=require`: migrations take a session lock that a pooled connection can lose |
| API | [Render](https://render.com) web service `dbnit` (<https://dbnit.onrender.com>) | Root directory `server`; build `npm ci --include=dev && npm run build`; start `npm run migrate -- up && npm start`; environment `DATABASE_URL` (Neon), `JWT_SECRET` (new random value), `CORS_ORIGIN=https://dbnit.netlify.app`, `NODE_VERSION=24` |
| Client | [Netlify](https://www.netlify.com) site `dbnit` | Everything is in `netlify.toml`: build in `client/` with `VITE_API_URL=/api`, the `/api/*` proxy, security headers, long cache for hashed assets |

The start command applies new migrations before the API starts. Fill the catalog once and create the first admin from your machine. Put the Neon connection string into the `DATABASE_URL` variable of that terminal (it wins over `server/.env`):

```sh
cd server
npm run seed
npm run promote-admin -- <email>   # register on the live site first
```

The free Render plan sleeps when idle, so the first request after a pause can take up to a minute.

## Lab reports

Reports are in Ukrainian. Each version is a frozen copy on GitHub Pages. The final project report, with checks of the live app, is [docs/project.md](docs/project.md).

| Lab | Topic | What dbnit gets | Report | Version |
| --- | --- | --- | --- | --- |
| 1 | Environment and first page | Repository, `index.html`, README, GitHub Pages | [lab-01](docs/lab-01.md) | [open](https://ksusy.github.io/dbnit/lab-01/) |
| 2 | Semantics and forms | Pages with semantic layout, "Suggest a module" form | [lab-02](docs/lab-02.md) | [open](https://ksusy.github.io/dbnit/lab-02/) |
| 3 | Flexbox and Grid | One stylesheet, page grid, module cards | [lab-03](docs/lab-03.md) | [open](https://ksusy.github.io/dbnit/lab-03/) |
| 4 | Responsive design and design system | Tokens, mobile-first layout, dark theme | [lab-04](docs/lab-04.md) | [open](https://ksusy.github.io/dbnit/lab-04/) |
| 5 | JavaScript and DOM | Theme switch, filters, search, details dialog | [lab-05](docs/lab-05.md) | [open](https://ksusy.github.io/dbnit/lab-05/) |
| 6 | TypeScript and Vite | Typed client built with Vite | [lab-06](docs/lab-06.md) | [open](https://ksusy.github.io/dbnit/lab-06/) |
| 7 | React | Components, forms, routing | [lab-07](docs/lab-07.md) | [open](https://ksusy.github.io/dbnit/lab-07/) |
| 8 | REST API | Express server with `/api/v1/modules` | [lab-08](docs/lab-08.md) | [open](https://ksusy.github.io/dbnit/lab-08/) (the API runs locally) |
| 9 | Database and CRUD | PostgreSQL schema, migration, seed, CRUD | [lab-09](docs/lab-09.md) | [open](https://ksusy.github.io/dbnit/lab-09/) (read-only copy) |
| 10 | Security and deployment | Login, roles, hardening, deployment setup | [lab-10](docs/lab-10.md) | [open](https://ksusy.github.io/dbnit/lab-10/) (read-only copy), [live app](https://dbnit.netlify.app) |

## AI usage (Використання ШІ)

Every AI use is listed here. Lab reports in `docs/` were drafted with Claude Code and checked by me against the code and the screenshots.

| Lab | Tool | Purpose | How checked |
| --- | --- | --- | --- |
| 1 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting files and README; automated review against the lab requirements | Read every line, W3C validator, opened the page on desktop and phone |
| 2 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting pages and SVG illustrations, automated checks; independent review against the lab requirements | Read every line, W3C validator, Lighthouse, keyboard walkthrough, submitting an empty form; checked each review remark before fixing |
| 3 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting `styles.css` and markup, automated checks for `style=`, `!important` and id selectors; independent review | Read every rule, viewed the pages at 1280 and 400 px, checked struck-through rules in the styles panel; checked each review remark before fixing |
| 4 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting design tokens and moving components onto them, forbidden-pattern checks; independent review | Read every CSS line, confirmed `styles.css` has no direct colors, compared the layout at three widths; checked each review remark before fixing |
| 5 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting `app.js`, `theme.js`, markup and styles, requirement review, mechanical checks (`innerHTML`, `style=`, `!important`); second opinion | Read all the code, tried it in the browser on the published version; checked each remark in the code before fixing |
| 6 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting types, data checks and the `app.js` to TypeScript move, ESLint, Prettier, Husky and workflow setup; independent review | Read every line, ran `npm run lint` and `npm run build` myself, checked the published catalog in the browser; checked each review remark before fixing |
| 7 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting components, `useFetch`, forms and routes, automated checks (lint, build, forbidden patterns); independent review | Read every line, `npm run lint`, `npm run build`, checked three states, direct links and the form on the published version; checked each review remark before fixing |
| 8 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, `server/` code, request collection, review against the lab, mechanical checks; read-only second opinion | Ran the server, checked responses with `curl`, `tsc` and the linter; checked each remark against the code because it can be wrong |
| 9 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, migrations, seed, PostgreSQL repository, database error handling, client-to-API wiring, review of schema and code, mechanical checks; second read-only review | Ran migrations and seed on a real database, checked queries and errors in `psql`, went through the full cycle in the browser, read the `EXPLAIN` plans myself; checked each remark before fixing |
| 10 | Claude Code (Opus, Sonnet, Haiku) | Planning, drafting auth, hardening, CI and deployment config, security audit, review. A Gemini review via Antigravity CLI was attempted but produced no output (missing permission to run commands) | Read every line, repeated the `curl` checks on the local API, Lighthouse, `npm audit`, `npm run lint` and `npm run build` in CI |
| Final project | Claude Code (Opus, Sonnet, Haiku) | Improving the formatting of the report `docs/project.md` | Went through every scenario on the live site myself; checked each fact against the code, the screenshots and the API responses |
| Docs | Claude Code (Opus, Sonnet, Haiku) | Drafting the lab reports 1–10 and this README; screenshots with headless Chrome; review of the reports against the course materials | Checked each fact against the code, the branches and the screenshots |

## License

MIT. See [LICENSE](LICENSE).
