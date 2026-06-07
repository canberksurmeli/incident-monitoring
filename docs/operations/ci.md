# CI pipeline

> **Status:** documented — planned.
> **Key files (planned):** `.github/workflows/ci.yml`.

A GitHub Actions pipeline that gates every push/PR on formatting, linting, build, and tests,
and validates the Docker images build.

## Triggers

- `push` and `pull_request` on the default branch.

## Jobs

1. **Setup** — checkout, Node 20, pnpm with cache, `pnpm install --frozen-lockfile`.
2. **Check** — `pnpm check` (Biome format + lint) — the same gate developers run locally.
3. **Build** — `pnpm -r build` (shared → producer → backend → frontend), topological.
4. **Test** — `pnpm -r test`:
   - frontend + backend unit tests run directly (Vitest);
   - backend **integration tests** start real Postgres + Redis on demand via
     [Testcontainers](https://testcontainers.com) over the runner's Docker daemon
     (GitHub Actions `ubuntu-latest` provides Docker), so no separate `services:` block
     is needed.
5. **Docker build** — build each app image (`apps/*/Dockerfile`) to catch Dockerfile/monorepo
   build regressions (no push; build-only validation).

## Design decisions

- **Biome `check` is the gate** — identical rules locally and in CI (no drift).
- **Frozen lockfile** for reproducible installs.
- **Topological build** via `pnpm -r` respects workspace dependencies.
- **Docker build validated in CI** so `docker compose up` can't silently break.

## Out of scope

- Publishing/deploying images (this is an example pipeline, not a release pipeline) — noted as
  an extension.

## Related

- Local scripts mirrored by CI → root `package.json` (`check`, `build`, `test`)
- Images built here → [docker-compose](./docker-compose.md)
