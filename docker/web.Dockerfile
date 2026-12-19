# syntax=docker/dockerfile:1
# The web app. Build from the repository root: docker build -f docker/web.Dockerfile .
# Targets: `runner` (the default, last stage) and `migrate` (a one-off container that runs the migrations and the seed).
ARG NODE_IMAGE=node:24.22.3-bookworm-slim

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# openssl: the Prisma command line tool needs it. ca-certificates: calls to Stripe, Google and SMTP2GO.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
WORKDIR /app
COPY . .
# Values that the browser needs are part of the build. They are public by nature (they are visible in the page).
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY=""
ARG NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY=""
ARG NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=""
ARG NEXT_PUBLIC_GLITCHTIP_DSN=""
ARG NEXT_PUBLIC_REALTIME_URL=""
# The site address goes into the page head, the structured data and robots.txt when the pages are prerendered.
ARG APP_URL="http://localhost:3000"
ENV APP_URL=$APP_URL \
    NEXT_PUBLIC_RECAPTCHA_SITE_KEY=$NEXT_PUBLIC_RECAPTCHA_SITE_KEY \
    NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY \
    NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=$NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID \
    NEXT_PUBLIC_GLITCHTIP_DSN=$NEXT_PUBLIC_GLITCHTIP_DSN \
    NEXT_PUBLIC_REALTIME_URL=$NEXT_PUBLIC_REALTIME_URL \
    NEXT_TELEMETRY_DISABLED=1 \
    SKIP_ENV_VALIDATION=1
# The build has no secrets and no database. The real checks run when the container starts.
RUN npx prisma generate && npx next build

# One-off container: `docker compose run --rm migrate`. It has the Prisma CLI, tsx and the source.
FROM build AS migrate
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "npx prisma migrate deploy && npm run db:seed"]

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
