# Incident Monitoring & Event Correlation Platform

Real-time incident monitoring platform. Operational events flow through **Kafka**, are
processed and persisted by a **NestJS** backend, with live state and counters held in
**Redis** and durable history in **PostgreSQL**. A **React** dashboard visualizes everything
with **WebSocket** real-time updates, JWT auth, and a grounded AI assistant.

> Built for a senior take-home assignment. One `docker compose up` brings up the whole stack.

## Screenshots

**Dashboard** — real-time overview: live metric cards, severity/status charts, top sources, and a streaming event feed (new events flash on arrival).

![Dashboard](dashboard.png)

**Events** — filterable, paginated incident log with severity/status badges and live relative timestamps.

![Events](events.png)

**Services** — per-service health: open incidents, total events, latest severity, and last-seen time, with Healthy / Degraded / Down status.

![Service status](services.png)

**Settings** — appearance (dark/light theme) and demo controls: drive the event producer and view seeded credentials. Shown here in light theme.

![Settings](settings.png)

## Architecture

```mermaid
flowchart LR
  P[Event Producer<br/>apps/producer] -->|JSON events| K((Kafka))
  K -->|consume + validate| B[Backend<br/>apps/backend]
  B -->|invalid / poison| DLQ((incident-events.dlq))
  B --> R[(Redis<br/>live state + counters)]
  B --> PG[(PostgreSQL<br/>event history)]
  B -->|REST + WebSocket| F[React Dashboard<br/>apps/frontend]
  R --> B
  PG --> B
```



- **Producer** publishes synthetic incident events to Kafka (manual or on an interval).
- **Backend** consumes them, validates with zod, persists an idempotent upsert to Postgres,
updates Redis counters/state, and pushes deltas over WebSocket. Bad messages are retried
then dead-lettered.
- **Redis** holds aggregated counters, per-service health, recent events, and a cached summary
(rebuilt from Postgres on startup / recovery; Postgres is the source of truth).
- **Frontend** is a dark/light React dashboard: summary, charts, event table with filters,
service status, real-time updates, and an AI assistant.

Full design: `[docs/architecture/overview.md](docs/architecture/overview.md)` and the
per-feature docs under `[docs/](docs/)`.

## Tech stack


| Area             | Choice                                                          |
| ---------------- | --------------------------------------------------------------- |
| Monorepo         | pnpm workspaces                                                 |
| Backend          | NestJS (controller / service / repository), TypeORM             |
| Validation       | zod (shared package, single source of truth) + Swagger          |
| Messaging        | Kafka (kafkajs): consumer group, manual commit, DLQ, retry      |
| State / cache    | Redis (ioredis)                                                 |
| Persistence      | PostgreSQL + TypeORM migrations                                 |
| Real-time        | WebSocket (socket.io)                                           |
| Auth             | JWT + RBAC (ADMIN / VIEWER), bcrypt, seeded users               |
| Observability    | winston structured logs, Terminus health, Prometheus `/metrics` |
| AI assistant     | Provider strategy (mock / OpenAI / OpenRouter / Anthropic)      |
| Frontend         | React + Vite + TypeScript + React Query + Tailwind              |
| Containerization | Docker / Docker Compose                                         |


## Quickstart

Prerequisites: Docker & Docker Compose.

```bash
docker compose up -d --build
```

Then open:


| URL                                                              | What                                   |
| ---------------------------------------------------------------- | -------------------------------------- |
| [http://localhost:5173](http://localhost:5173)                   | **React dashboard** (log in below)     |
| [http://localhost:3000/api/docs](http://localhost:3000/api/docs) | **Swagger / OpenAPI** for the REST API |
| [http://localhost:3000/metrics](http://localhost:3000/metrics)   | Prometheus metrics                     |
| [http://localhost:8080](http://localhost:8080)                   | Kafka UI (inspect topics & messages)   |
| [http://localhost:3001](http://localhost:3001)                   | Producer control API                   |


### Demo credentials

Everything behind `/api` requires login. Seeded users:


| Role     | Username | Password    | Can do                                  |
| -------- | -------- | ----------- | --------------------------------------- |
| `ADMIN`  | `admin`  | `admin123`  | Everything, incl. updating event status |
| `VIEWER` | `viewer` | `viewer123` | Read-only                               |


### Driving the demo

Events are **not** auto-generated. Start the stream one of three ways:

- Dashboard header → **Simulate Event** (publishes one), or **Settings → Start auto**.
- Producer API: `curl -X PUT localhost:3001/auto -H 'Content-Type: application/json' -d '{"running":true,"intervalMs":500}'`
- Toggle dark/light with the theme button in the header.

Watch the dashboard counts, charts, service health, and event stream update live.

## Configuration

Compose ships working defaults; copy `.env.example` → `.env` at the repo root to override.


| Variable                             | Default     | Purpose                                  |
| ------------------------------------ | ----------- | ---------------------------------------- |
| `JWT_SECRET`                         | dev value   | JWT signing secret                       |
| `ADMIN_PASSWORD` / `VIEWER_PASSWORD` | demo values | Seeded user passwords                    |
| `POSTGRES_USER/PASSWORD/DB`          | `incident`  | Database credentials                     |
| `AI_PROVIDER`                        | `mock`      | `mock`                                   |
| `AI_API_KEY`                         | *(unset)*   | Key for a real AI provider (else `mock`) |


The AI assistant runs **keyless** by default (`mock`, rule-based, grounded in real data). Set
`AI_PROVIDER` + `AI_API_KEY` to use a real LLM, no code change.

## REST API


| Method | Path                          | Description                                                                    |
| ------ | ----------------------------- | ------------------------------------------------------------------------------ |
| `POST` | `/api/auth/login`             | Log in, returns a JWT                                                          |
| `GET`  | `/api/auth/me`                | Current user                                                                   |
| `GET`  | `/api/events`                 | List events (filter: severity/status/source/service/search, paginated, sorted) |
| `GET`  | `/api/events/:eventId`        | Event detail                                                                   |
| `PUT`  | `/api/events/:eventId/status` | Update status (ADMIN), reflected in Redis + WS                                 |
| `GET`  | `/api/dashboard/summary`      | Totals, counters, per-service summary                                          |
| `GET`  | `/api/services`               | Full per-service health                                                        |
| `POST` | `/api/ai/chat`                | Ask the grounded incident assistant                                            |


Interactive docs at `**/api/docs`** (generated from the zod schemas).

## Development

```bash
pnpm install
pnpm -r build       # shared → producer → backend → frontend
pnpm check          # Biome format + lint
pnpm -r test        # unit + integration tests (see note)
```

> **Tests**: the frontend uses Vitest + Testing Library (component/hook/lib units).
> The backend has zod/unit tests plus HTTP **integration tests** that spin up real
> Postgres + Redis via [Testcontainers](https://testcontainers.com) and exercise the
> API end-to-end (auth, filtering, validation, RBAC, status update + Redis projection).
> The integration suite needs a running Docker daemon (already required for the stack).

## Repository layout

```
apps/
  producer/   Kafka event producer (control API)
  backend/    consumer + REST/WS API + Redis/Postgres + auth + AI + observability
  frontend/   React dashboard (dark/light)
packages/
  shared/     @incident/shared: zod schemas + types shared by all apps
docs/         architecture & per-feature documentation
infra/k8s/    Kubernetes manifests (bonus)
.github/      CI pipeline
```

## Bonus features included

WebSocket real-time · PostgreSQL persistence · Swagger/OpenAPI · unit + integration tests · JWT auth + RBAC ·
dead-letter topic · Kafka retry/backoff · structured logging + metrics + health · AI assistant ·
CI pipeline · architecture diagram · Kubernetes manifests · dark/light theming.

## Known limitations

- **No distributed tracing**: observability covers structured JSON logs, Prometheus metrics and
correlation IDs (`requestId` / `eventId`), but there are no spans/traces. A request or event can
be *filtered* across logs by its correlation id, yet not viewed as a single timed, cross-service
trace. OpenTelemetry was a deliberate scope decision (see improvements below).
- **Retry, not a circuit breaker**: transient failures use bounded exponential-backoff retry +
graceful Redis degradation, but there is no true circuit breaker (open/half-open state).
- **Non-transactional Redis projection**: the Postgres→Redis counter update is not atomic.
Counters self-heal via the bootstrap rebuild-from-Postgres, but there is no periodic
reconciliation while running.
- **Frontend a11y gaps**: the event detail modal has no Esc-to-close / focus-trap / `role="dialog"`,
and table rows are click-only (not keyboard-focusable).
- **In-place status update**: no status-transition history (a `status_history` audit table is
a noted upgrade).
- **`ILIKE` search**: fine at this scale; full-text / trigram indexing would scale further.
- **Producer** `eventId` is an in-memory sequence (resets on restart).
- **JWT access token only** (no refresh token).
- **Single Kafka broker** (KRaft) for the local stack; the consumer group is multi-instance
ready.
- **K8s manifests** assume external/managed Kafka/Redis/Postgres (no in-cluster stateful infra).
- AI `openai-oauth` mode is intentionally out of scope; the evaluated stack uses `mock` or an
API key.

## Possible improvements

- **OpenTelemetry tracing** with a collector + Jaeger, context propagated through Kafka message
headers for end-to-end `producer → Kafka → consumer → Postgres/Redis → WebSocket` traces.
- **`status_history` audit table** to record every status transition (who/when/from→to).
- **Full-text / trigram (`pg_trgm`) search index** instead of `ILIKE` for large event volumes.
- **Circuit breaker** (e.g. `opossum`) around Postgres, Redis and the external AI provider.
- **Periodic counter reconciliation** job to correct any Postgres↔Redis drift without a restart.
- **Refresh-token rotation** on top of the current access-token-only JWT flow.
- **Accessibility pass**: dialog semantics + focus management for the modal, keyboard-navigable
event rows.
- **Helm chart** and optional in-cluster stateful infra for a self-contained Kubernetes deploy.

## Acceptance self-check

Kafka producer ✓ · Kafka consumer ✓ · meaningful Redis ✓ · React dashboard ✓ · REST API ✓ ·
Docker Compose ✓ · README ✓ · event filtering ✓ · status update ✓.