# Build context is the repo root (monorepo: depends on packages/shared).

# 1) deps: cached dependency install from manifests only.
FROM node:22-slim AS deps
RUN corepack enable
WORKDIR /repo
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/backend/package.json apps/backend/
COPY apps/producer/package.json apps/producer/
COPY apps/frontend/package.json apps/frontend/
RUN pnpm install --frozen-lockfile --filter "@incident/frontend..."

# 2) build: add source and produce the static bundle.
FROM deps AS build
ARG VITE_API_BASE_URL=http://localhost:3000/api
ARG VITE_WS_URL=http://localhost:3000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_WS_URL=$VITE_WS_URL
COPY packages/shared packages/shared
COPY apps/frontend apps/frontend
RUN pnpm --filter @incident/shared build && pnpm --filter @incident/frontend build

# 3) runtime: static files served by nginx.
FROM nginx:1.27-alpine AS runtime
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/frontend/dist /usr/share/nginx/html
EXPOSE 80
