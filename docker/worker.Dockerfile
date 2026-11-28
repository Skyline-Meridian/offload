# syntax=docker/dockerfile:1
# The worker: the outbox, the job schedule and the audit retention. Build from the repository root.
ARG NODE_IMAGE=node:24.22.3-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
WORKDIR /app
COPY . .
ENV SKIP_ENV_VALIDATION=1
RUN npx prisma generate && node scripts/build-workers.mjs

# Only what the worker needs when it runs. `sharp` brings its linux-x64 binary with it.
FROM ${NODE_IMAGE} AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
# The flag is needed because the shared server code imports `cache` from React (see scripts/build-workers.mjs).
CMD ["node", "--conditions=react-server", "dist/worker/index.mjs"]
