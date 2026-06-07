# Observability

> **Status:** implemented.
> **App:** `apps/backend` (and `apps/producer` for logs).
> **Key files:** `observability/winston.config.ts` (logger options),
> `observability/request-context.ts` (correlation id store),
> `common/correlation.middleware.ts` (HTTP correlation + access log),
> `observability/metrics.service.ts` + `metrics.controller.ts` (Prometheus),
> `health/health.controller.ts` (Terminus).

Three pillars: **structured logs**, **metrics**, and **health** — so the system is
debuggable and its behaviour is visible, satisfying the "no `console.log`" standard with a
real logger.

## Structured logging

- **`winston`** (wired into NestJS via **`nest-winston`**) is the application logger:
  `app.useLogger(...)` routes every Nest `Logger` call through it, so all modules log with
  consistent levels and context and no `console.*` is used (coding standard).
- **Output by environment:** colorized, human-readable Nest-style lines in development;
  **structured JSON** in production (`NODE_ENV=production`). The level comes from `LOG_LEVEL`
  (winston levels: `error`/`warn`/`info`/`http`/`verbose`/`debug`/`silly`).
- A **correlation id** (`requestId`) ties together the logs of one unit of work. Because
  winston has no built-in per-request context, it is provided with Node's
  **`AsyncLocalStorage`** (`request-context.ts`) and injected into every record by a custom
  winston format:
  - **HTTP:** `CorrelationMiddleware` reads or generates `x-request-id`, echoes it on the
    response header, and runs the request inside the async context — so every log emitted
    while handling the request carries the same `requestId`. It also emits a one-line access
    log (`METHOD url status durationms`) on completion, skipping `/api/health` and `/metrics`.
  - **Kafka:** ingestion runs inside the same context bound to the **`eventId`**, so one
    event's path (validate → persist → redis → emit) is greppable end to end.

## Metrics

- A Prometheus **`/metrics`** endpoint (`prom-client`) exposes default process metrics plus
  ingestion counters: events consumed, events ingested, duplicates skipped, dead-lettered,
  retries, and an end-to-end processing-duration histogram.

## Health

- **`@nestjs/terminus`** exposes a liveness/readiness endpoint (`/api/health`) checking
  Postgres and Redis — reused by the Docker Compose healthchecks (public endpoint).

## Design decisions

- **winston** for the application logger: familiar API, flexible formats/transports, JSON in
  prod and pretty in dev from one config.
- **One correlation id per request/message** via `AsyncLocalStorage`, injected by a winston
  format — no need to thread an id through every call.
- **Terminus** health drives Compose healthchecks (ties into startup ordering).
- **Prometheus** counters/histogram give the pipeline real, scrapeable metrics.

## Standards compliance

No `console` in app code (logger only); config via env (zod); structured, correlated,
greppable output; health for orchestration.

## Related

- Startup ordering / healthchecks → [docker-compose](../operations/docker-compose.md)
- Where ingestion log points sit → [event-ingestion](./event-ingestion.md)
