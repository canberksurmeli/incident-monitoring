# Build context is the repo root (monorepo: depends on packages/shared).

# 1) deps: install from manifests only — this layer is cached and reused across
#    source changes, so pnpm is downloaded/installed once (not on every build).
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
RUN pnpm install --frozen-lockfile --filter "@incident/backend..."

# 2) build: add source and compile (only this layer rebuilds on code changes).
FROM deps AS build
COPY packages/shared packages/shared
COPY apps/backend apps/backend
RUN pnpm --filter @incident/shared build && pnpm --filter @incident/backend build

# 3) runtime: production image.
FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/backend
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/main.js"]
