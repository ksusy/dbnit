# dbnit

Find weak spots in your database before they hurt.

## About

**Problem.** Small teams design a database once and rarely review it. Tables end up without primary keys, foreign keys without indexes, timestamps that never update. Nobody notices until the app slows down or data becomes inconsistent.

**Solution.** A public catalog of checks (rules, agent skills, packs) plus a schema analyzer. You paste SQL DDL and get findings with severity, an explanation and a ready SQL fix.

**Users.** Students and junior developers, small teams without a DBA, teachers reviewing student databases.

**Roles.**

- Guest: browse the catalog, copy an install command.
- Free: analyze schemas with basic rules, see history.
- VIP: use all rules, view statistics, get an AI-assisted improvement plan within a token quota.
- Admin: manage the catalog and roles.

**Module kinds.**

- `RULE`: a deterministic check.
- `SKILL`: an agent skill to install.
- `AI`: AI-assisted analysis (VIP).
- `PACK`: a ready set of modules.

**Categories.** Structure, Keys & relations, Indexes, Triggers & timestamps, Constraints, Naming, Business logic, Packs.

## Data entities

| Entity | Purpose |
| --- | --- |
| Module | One check, skill or pack in the catalog. |
| Category | Groups modules by topic. |
| Platform | A tool or database a module works with. |
| ModulePlatform | Join table: which modules work on which platforms. |
| User | A person with a role (Guest, Free, VIP, Admin). |
| Connection | A database a user wants to check. |
| CheckRun | One run of checks against a connection. |
| Finding | One problem found by a check run, with a fix. |

## Lab plan

| Lab | Topic | What dbnit gets |
| --- | --- | --- |
| 1 | Environment and first page | Repository, `index.html`, README, GitHub Pages |
| 2 | Semantics and forms | Pages with semantic layout, "Suggest a module" form |
| 3 | Flexbox and Grid | One stylesheet, page grid, module cards |
| 4 | Responsive design and design system | Tokens, mobile-first layout, dark theme |
| 5 | JavaScript and DOM | Theme switch, filters, search, details dialog |
| 6 | TypeScript and Vite | Typed client built with Vite |
| 7 | React | Components, forms, routing |
| 8 | REST API | Express server with `/api/v1/modules` |
| 9 | Database and CRUD | PostgreSQL schema, migration, seed, CRUD |
| 10 | Security and deployment | Login, roles, hardening, live deployment |

## Links

- Live app: <https://dbnit.netlify.app> (client on Netlify, API on Render, database on Neon)
- Versions signpost: <https://ksusy.github.io/dbnit/>
- Lab 1: <https://ksusy.github.io/dbnit/lab-01/>
- Lab 2: <https://ksusy.github.io/dbnit/lab-02/>
- Lab 3: <https://ksusy.github.io/dbnit/lab-03/>
- Lab 4: <https://ksusy.github.io/dbnit/lab-04/>
- Lab 5: <https://ksusy.github.io/dbnit/lab-05/>
- Lab 6: <https://ksusy.github.io/dbnit/lab-06/>
- Lab 7: <https://ksusy.github.io/dbnit/lab-07/>
- Lab 8: <https://ksusy.github.io/dbnit/lab-08/> (the API runs locally)
- Lab 9: <https://ksusy.github.io/dbnit/lab-09/> (read-only copy)
- Lab 10: <https://ksusy.github.io/dbnit/lab-10/> (read-only copy; sign-in works on the live app)
- Repository: <https://github.com/ksusy/dbnit>

## Run locally

```sh
git clone https://github.com/ksusy/dbnit.git
cd dbnit
git config commit.template .gitmessage
```

Set up the API (the client imports its shared Zod schema, but has its own `zod` copy, so `client/` installs on its own):

```sh
cd server
npm ci
cp .env.example .env
```

Fill `.env`: `PORT=3000`, `CORS_ORIGIN=http://localhost:5173` (an origin, no trailing slash) and `JWT_SECRET` — a random string of at least 32 characters that signs the session tokens, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. The API is then at <http://localhost:3000/api/v1/modules>. `npm run build` type-checks and compiles to `dist/`, `npm start` runs the compiled server.

The API stores data in PostgreSQL. Have PostgreSQL running locally and create the database once (`createdb dbnit`, or `CREATE DATABASE dbnit;` in `psql`). Local services can listen on different ports (5432 or 5433 are common), so use the port yours really uses. Put the connection string in `server/.env`, for example `DATABASE_URL=postgres://postgres:<password>@localhost:5432/dbnit`, then create the tables. No local PostgreSQL? Start one in Docker and use `postgres://dbnit:<password>@localhost:5434/dbnit`:

```sh
docker run -d --name dbnit-postgres -e POSTGRES_USER=dbnit -e POSTGRES_PASSWORD=<password> -e POSTGRES_DB=dbnit -p 127.0.0.1:5434:5432 -v dbnit-pgdata:/var/lib/postgresql postgres:18
```

Create the tables:

```sh
npm run migrate -- up
```

`npm run migrate -- down` rolls the last migration back.

Fill them with the modules from `client/public/data/modules.json` (safe to run again, it skips existing slugs):

```sh
npm run seed
```

Start the API:

```sh
npm run dev
```

The request collection lives in `server/requests/`. Open the folder in [Bruno](https://www.usebruno.com/), pick the `local` environment and run the collection against a fresh server: the requests go in order (create → change → delete) and each one checks its status.

Reading modules is public; creating, changing and deleting them needs an admin. Register through the site or `POST /api/v1/auth/register`, then run `npm run promote-admin -- <email>` in `server/` to make that account an admin. The Bruno collection logs in as the admin from `server/requests/environments/local.bru` (`adminEmail`, `adminPassword`): register that account once and promote it.

Install and start the Vite dev server, then open <http://localhost:5173/dbnit/lab-10/>:

```sh
cd ../client
npm ci
npm run dev
```

Check the production build:

```sh
npm run build
npm run preview
```

Lint and format (ESLint + Prettier, zero warnings). A pre-commit hook runs ESLint and Prettier on the staged files:

```sh
npm run lint
npm run format
```

Without settings the catalog is read-only: it loads `data/modules.json` with `fetch`, so open the site through a server, not from `file://`. This is also what the published GitHub Pages copy does: it has no API, so adding, editing and deleting are hidden there. To use the catalog with the local API, copy `client/.env.example` to `client/.env` and set `VITE_API_URL=/api`. The Vite dev server forwards `/api` to `http://localhost:3000`, so the browser sees one origin and the session cookie works; if the API runs on another port, start Vite with `VITE_PROXY_TARGET=http://localhost:<PORT>`. Restart `npm run dev`: the catalog now loads from the API, "Sign in" in the header opens the sign-in page, and the "Add a module" form and the Edit and Delete buttons in the details dialog work. The `git config` line turns on the commit message template.

## Publishing

Each push to a `lab-NN` branch runs a GitHub Actions workflow. From lab 8 it also lints and type-checks the server; from lab 6 it lints and builds the Vite client and publishes `client/dist`; the lab 1–5 branches keep their own older workflow that copies static files. The result goes into `gh-pages/lab-NN/` and the signpost page is rebuilt. Older versions stay frozen.

One-time setup after the first run: **Settings → Pages → Deploy from a branch → `gh-pages` / (root)**.

A separate CI workflow lints and type-checks the server and the client on every push and pull request.

## Deployment

The live app has three parts. The browser only talks to Netlify: it forwards `/api/*` to the API, so the session cookie stays on one site.

| Part | Service | Settings |
| --- | --- | --- |
| Database | [Neon](https://neon.tech) (PostgreSQL) | Create a project, copy the direct (not pooled) connection string with `sslmode=require`: migrations take a session lock that a pooled connection can lose |
| API | [Render](https://render.com) web service `dbnit-api` | Root directory `server`; build `npm ci --include=dev && npm run build`; start `npm run migrate -- up && npm start`; environment `DATABASE_URL` (Neon), `JWT_SECRET` (new random value), `CORS_ORIGIN=https://dbnit.netlify.app`, `NODE_VERSION=24` |
| Client | [Netlify](https://www.netlify.com) site `dbnit` | Everything is in `netlify.toml`: build in `client/` with `VITE_API_URL=/api`, the `/api/*` proxy, security headers, long cache for hashed assets |

The start command applies new migrations before the API starts. Fill the catalog once and create the first admin from your machine. Put the Neon connection string into the `DATABASE_URL` variable of that terminal (it wins over `server/.env`):

```sh
cd server
npm run seed
npm run promote-admin -- <email>   # register on the live site first
```

Secrets live only in the service settings and in the ignored `server/.env`, never in the repository. The free Render plan sleeps when idle, so the first request after a pause can take up to a minute.

## AI usage

Every AI use is listed here.

| Lab | Tool | Purpose | How checked |
| --- | --- | --- | --- |
| 1 | Claude Code (Opus, Sonnet, Haiku); Antigravity CLI (Gemini) | Planning, drafting files and README; automated review against the lab requirements | Read every line, W3C validator, opened the page on desktop and phone |

## License

MIT. See [LICENSE](LICENSE).
