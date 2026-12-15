---
inclusion: always
---

# Development Workflow

How all development and coding work is done on this project: branches, commits, secrets, and how code moves from a developer's machine to production. These rules apply to every change: code, docs, configuration and workflows.

The repository is on GitHub Free, so GitHub does not enforce branch protection. These rules are the only protection, and must be followed exactly.

## Branches

| Branch | Purpose | Who writes to it | Deploys to |
|---|---|---|---|
| `main` | Production | Pull request merged by the user | Production VM |
| `dev` | Integration of finished work | Commits, and merges from `feature/*` and `fix/*` | Nothing |
| `feature/<short-name>` | New work, for example `feature/player-directory` | Commits | Nothing |
| `fix/<short-name>` | Bug fixes, for example `fix/offer-expiry-time` | Commits | Nothing |

- `main` and `dev` are permanent. They are never deleted, renamed or rewritten.
- `feature/*` and `fix/*` branches are short-lived. They start from the latest `dev`, merge back into `dev`, and are deleted after the merge.
- Branch names are lower case, with words separated by hyphens.
- An urgent production fix still goes `fix/*` → `dev` → `main`. There is no shortcut into `main`.

### Staging (later)

There is no staging environment until the first version is launched. After launch, a permanent `staging` branch and a staging VM are added, and the flow becomes `dev` → `staging` → `main`, so nothing reaches production without being tested on staging first. From then on, `staging` follows the same rules as `main`: no direct commits, pushes or merges by the agent. This guide is updated when staging is added.

## Rules for the agent

1. **Never commit to `main`** (or `staging`, once it exists). Before every commit, check the current branch with `git branch --show-current`. If it is `main` or `staging`, stop, and move the work to `dev` or a new `feature/*` or `fix/*` branch first.
2. **Never push to `main`** (or `staging`). Pushes go only to `dev`, `feature/*` and `fix/*`.
3. **Never merge into `main`** (or `staging`), locally or on GitHub. Promotion is done by the user through a pull request. The agent may prepare the pull request description when asked.
4. **Work on a short-lived branch by default.** Use `feature/*` for new work and `fix/*` for bug fixes. Small, self-contained changes (for example a docs correction) may be committed on `dev` directly.
5. **Start from the latest `dev`:** `git fetch origin`, then create the branch from `origin/dev`.
6. **Ask before merging into `dev` and before pushing `dev`.** Committing on a `feature/*` or `fix/*` branch is fine; the merge and the push each need the user's go-ahead for that change. Prefer a pull request; a local merge followed by `git push origin dev` is allowed only when the user asks for it. An instruction to merge and push covers the work it names (for example one build phase), not later changes. If unsure, ask.
7. **Run the same checks as CI before any merge into `dev`,** and fix failures first. Merging with a failing check is not allowed. In this order, each as its own command:
   - `npm run format:check` (only files outside the untracked `.vscode/`, `AGENTS.md`, `CLAUDE.md` and `README.md` may fail it; those four are expected to be reported)
   - `npm run lint`
   - `npm run lint:styles`
   - `npm run typecheck`
   - `npm run build` (use `npx next build` if the script is slow; delete a stale `.next` if type errors come from old generated types)

   For a change that touches only docs or non-code files, `format:check` is enough; say so in the report. Tests run too once the project has them. After the push, look at the CI result for `dev` (`gh run list --branch dev --limit 3`) and report it; a failing run is fixed in a new `fix/*` branch, with the user's go-ahead to merge it.
8. **No history rewriting on shared branches:** no force push, no `git reset --hard`, no rebase of `dev` or `main`. Rebasing your own unpushed `feature/*` or `fix/*` branch is fine.
9. **Commit only what was asked,** naming files explicitly in `git add`. Never commit secrets, `.env.*` files (except `.env.example`), database dumps or the `wp-db-export/` folder.
10. **Commit messages:** one line in the imperative ("Add player directory filters"), with more detail in the body if needed.
11. **Ask before deleting** a branch that has not been merged.

## Promotion through pull requests

1. `feature/*` or `fix/*` → `dev`: pull request, checks must pass.
2. `dev` → `main`: pull request opened and merged by the user. Merging deploys to production.

## Secrets and environment files

| Where | What | Stored in |
|---|---|---|
| GitHub environment `production`, secrets | Every credential: deployment (VM host, SSH user and key, Google Cloud identity) and application (database passwords, Stripe, SMTP2GO, Kit, reCAPTCHA, Google keys, auth secrets) | GitHub, environment-scoped. A `staging` environment later has the same names with its own values |
| GitHub environment `production`, variables | Every other production setting (domain, bucket names, project id, email mode, public site keys) | GitHub, environment-scoped |
| `.env.local` | Application secrets and settings for local development | The developer's machine |
| `.env.prod` | Written on the production VM by every deploy from the GitHub environment (`scripts/deploy/render-env.mjs`). Never edited by hand | The production VM only, readable by the deploy user |
| `.env.example` | Every variable name with an empty or dummy value, and a comment on what it is for | Committed to the repository |

- The environment `production` accepts deployments from `main` only.
- `.env.local` and `.env.prod` are git-ignored and never committed, copied into images, printed in logs or written to workflow output.
- A new variable is added to `.env.example`, to `SETTINGS` in `scripts/deploy/render-env.mjs` and to the "Write the settings file" step of `deploy-production.yml`, in the same commit as the code that needs it. Its value is set in the GitHub environment.
- Secret values are set with `gh secret set <NAME> --env production` (value on stdin) and are never typed into chat, commits or logs.

## CI/CD with GitHub Actions and Docker Compose

| Workflow | Runs on | What it does |
|---|---|---|
| `ci.yml` | Every push to `dev`, `feature/*`, `fix/*`, and every pull request | Install, lint, type check, tests, build. No deployment. |
| `deploy-production.yml` | Push to `main` (that is, a merged pull request) | Checks, then build and deploy to the production VM |
| `deploy-staging.yml` | Added after launch: push to `staging` | The same steps for the staging VM |

**Deploy steps** (`01` design section 16.3):
1. Run the CI checks again on the merged code.
2. Build the `web`, `realtime` and `worker` Docker images, tagged with the commit SHA.
3. Push them to the container registry (Google Artifact Registry in `europe-west2`).
4. Build `.env.prod` from the GitHub environment `production`, then connect to the VM over SSH using the environment's SSH secrets and copy the compose files and `.env.prod` there.
5. On the VM, with the production Compose file and the new `.env.prod`: `docker compose pull`, run the database migrations in a one-off `web` container, then `docker compose up -d`.
6. Check `/api/health`. If it fails, redeploy the previous image tag and alert.

- **Authentication to Google Cloud** uses Workload Identity Federation (OIDC), so no Google service-account key is stored in GitHub.
- **Production runs the image built from the merged commit,** never one rebuilt from other code.
- **The agent does not run deployments** and does not edit the deployment workflows unless the user asks.
