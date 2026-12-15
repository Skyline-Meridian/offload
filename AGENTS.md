<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Offload: instructions for coding agents

Offload is a recruitment platform for women's rugby (players, clubs, unions, colleges and universities, brands). It is built with Next.js, Prisma and PostgreSQL. `README.md` has the overview and the local set-up.

## Read these first

1. **Steering files in `.kiro/steering/`.** They are binding, and where they conflict with a general habit, they win:
   - `development-workflow.md`: branches, commits, merging, secrets, CI/CD. Never commit, push or merge to `main`. Ask before merging into `dev` or pushing `dev`.
   - `coding-standards.md`: styling tokens, reuse, data and UI separation, components, general code rules.
   - `shell-commands.md`: how to run shell commands (which command names, one command per call).
2. **The `docs/` folder is the source of truth for what to build and how.** Read the files for the area you touch before changing code:
   - `docs/requirements/`: what each area must do (`01` general, `02` players, `03` organisations, `04` offers and applications, `05` admin section, `06` subscriptions).
   - `docs/architectural design/`: the design for the same six areas.
   - `docs/implementation/`: how it is built, with the same numbering. `01` has the coding and UI rules in sections 17 to 19. `07. build_notes.md` lists where the build differs from the design and what is not yet tested.
   - `docs/migration/wordpress_data_migration.md`: the import from the old WordPress site.
3. If the docs and the code disagree, or the docs are silent, ask. Do not guess, and update the doc in the same change when you change behaviour.

## Working rules in short

- Work on a `feature/*` or `fix/*` branch, never on `main`. Name files explicitly in `git add`.
- Before a merge into `dev`, run `npm run format:check`, `lint`, `lint:styles`, `typecheck` and `build`, each as its own command.
- Design values come only from the tokens in `src/app/globals.css`. The look is the WordPress site's look. No raw colours, sizes or inline styles.
- Components render props only. Data loading is in route files, Server Actions call services, and only `src/server/` touches the database.
- Never read, print or commit values from `.env.local` or any `.env.*` file except `.env.example`. Never put personal data from the WordPress export in docs, logs or commits. `wp-db-export/` and `scripts/migration/` are git-ignored.
- Do not run deployments or edit the deployment workflows unless asked.
