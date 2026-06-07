# Build context is the repo root (monorepo: the app depends on packages/shared).

# 1) deps: cached dependency install from manifests only.
FROM node:22-slim AS deps
# procps provides `ps`, which `nest start --watch` needs to manage its child on reload.
RUN corepack enable \
  && apt-get update \
  && apt-get install -y --no-install-recommends procps \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/backend/package.json apps/backend/
COPY apps/producer/package.json apps/producer/
COPY apps/frontend/package.json apps/frontend/
RUN pnpm install --frozen-lockfile --filter "@incident/producer..."

# 2) build: add source and compile.
FROM deps AS build
COPY packages/shared packages/shared
COPY apps/producer apps/producer
RUN pnpm --filter @incident/shared build && pnpm --filter @incident/producer build

# 3) runtime.
FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/producer
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "dist/main.js"]
