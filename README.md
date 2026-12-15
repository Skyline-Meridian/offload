# Offload

Offload is a recruitment platform for women's rugby. Players build verified profiles, clubs, unions, colleges and universities and brands publish offers and message players, and organisations pay a subscription for access. It replaces the WordPress site at offloadagency.com.

## Stack

| Area | Technology |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 with design tokens in `src/app/globals.css`, SCSS modules where needed |
| Database | PostgreSQL 16, Prisma 7 |
| Sign-in | Better Auth (email and password), reCAPTCHA |
| Billing | Stripe subscriptions |
| Email | SMTP2GO templates, Kit for the newsletter |
| Files | Google Cloud Storage (local disk in development) |
| Maps | Google Maps and Places |
| Chat | A separate WebSocket server (`realtime/`) |
| Background jobs | A worker process (`worker/`) |
| Hosting | Docker Compose on a VM shared with Sportlyn, one Caddy on the VM as the reverse proxy, GitHub Actions for CI/CD |

## Getting started

You need Node.js 24.22.3 (see `.nvmrc`) and Docker.

1. Install the packages: `npm ci`
2. Create `.env.local` from `.env.example` and fill in the values (every variable is explained there). Keys for Stripe, SMTP2GO, Kit, Google and reCAPTCHA are only needed for the parts that use them.
3. Start the database: `npm run db:up` (PostgreSQL on `127.0.0.1:5433`; the four database roles are created on first start).
4. Apply the migrations and the seed: `npx prisma migrate deploy`, then `npm run db:seed`.
5. Start the app: `npm run dev`, then open http://localhost:3000.
6. Optional, in separate terminals: `npm run dev:worker` (emails, jobs, image processing) and `npm run dev:realtime` (chat).

While `OUTBOUND_MODE=redirect`, every email goes to `OUTBOUND_REDIRECT_EMAIL` and nothing is sent to Kit. With `EMAIL_DRIVER=log` emails are only logged. Uploaded files go to `.local-storage/` when `STORAGE_DRIVER=local`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run format:check` / `npm run format` | Prettier check / write |
| `npm run lint` | ESLint |
| `npm run lint:styles` | Stylelint for CSS and SCSS |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest) |
| `npm run db:up` / `db:down` | Start / stop the local database container |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply existing migrations |
| `npm run db:seed` | Seed reference data, plans and settings |
| `npm run build:workers` | Bundle the worker and realtime server into `dist/` |

CI runs the checks (format, lint, style lint, type check, tests, build) on every push to `dev`, `feature/*` and `fix/*` and on pull requests.

## Project layout

| Folder | Contents |
|---|---|
| `src/app/` | Routes, layouts and `globals.css` (the design tokens) |
| `src/components/` | UI components: `ui/`, `forms/`, `layout/`, `gates/`, `shared/` and one folder per module. Catalogue in `src/components/README.md` |
| `src/actions/` | Server Actions: parse input, check the user, call a service |
| `src/server/` | The only code that touches the database: DAL, services, policies, jobs, email, storage |
| `src/lib/` | Pure helpers, validation schemas, constants, routes, messages |
| `src/hooks/` | Client hooks |
| `src/content/` | Page text copied from the WordPress site |
| `prisma/` | Schema, migrations, seed and reference data |
| `worker/`, `realtime/` | The background worker and the chat server |
| `docker/`, `compose*.yaml` | Images, database set-up and backups |
| `scripts/` | Build, deploy and Stripe set-up scripts |
| `docs/` | Requirements, design, implementation notes and the migration guide |
| `.kiro/steering/` | Rules for working on the project: workflow, coding standards, shell commands |

## Documentation

All of it is in `docs/`. The six areas are numbered the same way in every folder: 01 general, 02 players, 03 organisations, 04 offers and applications, 05 admin section, 06 subscriptions.

- `docs/requirements/`: what the platform must do.
- `docs/architectural design/`: how it is designed.
- `docs/implementation/`: how it is built. `07. build_notes.md` lists the differences from the design, what has and has not been tested, and the owner's set-up checklist (SMTP2GO templates, Stripe, production server).
- `docs/migration/wordpress_data_migration.md`: moving the data from WordPress.

## Working on the project

- Branches: `main` is production and is changed only through a pull request merged by the owner. `dev` collects finished work. New work goes on `feature/*` or `fix/*` branches. Details in `.kiro/steering/development-workflow.md`.
- Code and design rules: `.kiro/steering/coding-standards.md` and `docs/implementation/01. general_implementation.md`, sections 17 to 19.
- Coding agents: see `AGENTS.md`.

## Deployment

Merging a pull request into `main` runs `deploy-production.yml`: checks, image build, push to the registry, then `docker compose` on the production VM. See `docs/implementation/01. general_implementation.md` (section 20) and `docs/implementation/07. build_notes.md` (section 3.3) for the secrets and the server set-up.

## Licence

Private project. All rights reserved.
